package mlclient

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type Client struct {
	base string
	http *http.Client
}

func New(baseURL string, timeout time.Duration) *Client {
	return &Client{base: strings.TrimRight(baseURL, "/"), http: &http.Client{Timeout: timeout}}
}

type features struct {
	RequestedAmount       int64    `json:"requested_amount_kopecks"`
	RequestedTermMonths   int      `json:"requested_term_months"`
	AnnualRate            float64  `json:"annual_rate"`
	NeedPurpose           string   `json:"need_purpose"`
	ConfirmedReceipts     *int64   `json:"confirmed_monthly_receipts_kopecks"`
	OperatingExpenses     *int64   `json:"monthly_operating_expenses_kopecks"`
	KnownDebtPayment      *int64   `json:"known_monthly_debt_payment_kopecks"`
	BusinessActive        bool     `json:"business_active"`
	CurrentOverdue        bool     `json:"current_overdue"`
	LegalForm             string   `json:"legal_form"`
	Secured               bool     `json:"secured"`
	ProductFamily         string   `json:"product_family"`
	MissingFinancialNames []string `json:"missing_financial_fields"`
}

type request struct {
	AnalysisRunID        string   `json:"analysis_run_id"`
	ApplicationID        string   `json:"application_id"`
	ApplicationVersion   int      `json:"application_version"`
	InputSnapshotID      string   `json:"input_snapshot_id"`
	FeatureSchemaVersion string   `json:"feature_schema_version"`
	ProductID            string   `json:"product_id"`
	Features             features `json:"features"`
}

type response struct {
	AnalysisRunID   string   `json:"analysis_run_id"`
	ApplicationID   string   `json:"application_id"`
	ApplicationVer  int      `json:"application_version"`
	InputSnapshotID string   `json:"input_snapshot_id"`
	ModelID         string   `json:"model_id"`
	ModelVersion    string   `json:"model_version"`
	AssessmentType  string   `json:"assessment_type"`
	Score           *float64 `json:"score"`
	ScoreMeaning    string   `json:"score_meaning"`
	Findings        []string `json:"findings"`
	MissingFields   []string `json:"missing_fields"`
	Recommendation  string   `json:"recommendation"`
	Limitations     []string `json:"limitations"`
}

func (c *Client) Assess(ctx context.Context, in port.ScoreRequest) (port.ScoreResponse, error) {
	s := in.Snapshot
	f := features{NeedPurpose: s.Form.NeedPurpose, AnnualRate: s.Product.AnnualRate, BusinessActive: s.Company.BusinessActive,
		CurrentOverdue: s.Company.CurrentOverdue, LegalForm: s.Company.LegalForm, Secured: s.Product.Secured, ProductFamily: string(s.Product.Family)}
	if s.Form.RequestedAmount != nil {
		f.RequestedAmount = int64(*s.Form.RequestedAmount)
	}
	if s.Form.RequestedTermMonths != nil {
		f.RequestedTermMonths = *s.Form.RequestedTermMonths
	}
	if v := s.Financials.ConfirmedMonthlyReceipts; v != nil {
		x := int64(*v)
		f.ConfirmedReceipts = &x
	} else {
		f.MissingFinancialNames = append(f.MissingFinancialNames, "confirmed_monthly_receipts")
	}
	if v := s.Financials.MonthlyOperatingExpenses; v != nil {
		x := int64(*v)
		f.OperatingExpenses = &x
	} else {
		f.MissingFinancialNames = append(f.MissingFinancialNames, "monthly_operating_expenses")
	}
	if v := s.Financials.KnownMonthlyDebtPayment; v != nil {
		x := int64(*v)
		f.KnownDebtPayment = &x
	} else {
		f.MissingFinancialNames = append(f.MissingFinancialNames, "known_monthly_debt_payment")
	}
	body, err := json.Marshal(request{AnalysisRunID: in.AnalysisRunID, ApplicationID: in.ApplicationID, ApplicationVersion: in.ApplicationVersion,
		InputSnapshotID: in.InputSnapshotID, FeatureSchemaVersion: in.FeatureSchemaVersion, ProductID: s.Product.ID, Features: f})
	if err != nil {
		return port.ScoreResponse{}, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.base+"/v1/assessments", bytes.NewReader(body))
	if err != nil {
		return port.ScoreResponse{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http.Do(req)
	if err != nil {
		return port.ScoreResponse{}, fmt.Errorf("ML недоступен: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return port.ScoreResponse{}, err
	}
	if resp.StatusCode != http.StatusOK {
		return port.ScoreResponse{}, fmt.Errorf("ML вернул статус %d", resp.StatusCode)
	}
	var r response
	if err := json.Unmarshal(raw, &r); err != nil {
		return port.ScoreResponse{}, fmt.Errorf("ML вернул несовместимый ответ: %w", err)
	}
	return port.ScoreResponse{AnalysisRunID: r.AnalysisRunID, ApplicationID: r.ApplicationID, ApplicationVer: r.ApplicationVer,
		InputSnapshotID: r.InputSnapshotID, ModelID: r.ModelID, ModelVersion: r.ModelVersion, AssessmentType: r.AssessmentType,
		Score: r.Score, ScoreMeaning: r.ScoreMeaning, Findings: r.Findings, MissingFields: r.MissingFields,
		Recommendation: r.Recommendation, Limitations: r.Limitations}, nil
}
