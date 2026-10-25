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
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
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
	var r response
	if err := c.post(ctx, "/v1/assessments", request{AnalysisRunID: in.AnalysisRunID, ApplicationID: in.ApplicationID,
		ApplicationVersion: in.ApplicationVersion, InputSnapshotID: in.InputSnapshotID, FeatureSchemaVersion: in.FeatureSchemaVersion,
		ProductID: s.Product.ID, Features: f}, &r); err != nil {
		return port.ScoreResponse{}, err
	}
	return port.ScoreResponse{AnalysisRunID: r.AnalysisRunID, ApplicationID: r.ApplicationID, ApplicationVer: r.ApplicationVer,
		InputSnapshotID: r.InputSnapshotID, ModelID: r.ModelID, ModelVersion: r.ModelVersion, AssessmentType: r.AssessmentType,
		Score: r.Score, ScoreMeaning: r.ScoreMeaning, Findings: r.Findings, MissingFields: r.MissingFields,
		Recommendation: r.Recommendation, Limitations: r.Limitations}, nil
}

// post отправляет JSON и разбирает ответ; ошибки транспорта, статуса и формата различаются в тексте.
func (c *Client) post(ctx context.Context, path string, in any, out any) error {
	body, err := json.Marshal(in)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.base+path, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http.Do(req)
	if err != nil {
		return fmt.Errorf("ML недоступен: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return err
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("ML вернул статус %d", resp.StatusCode)
	}
	if err := json.Unmarshal(raw, out); err != nil {
		return fmt.Errorf("ML вернул несовместимый ответ: %w", err)
	}
	return nil
}

// Контракт POST /v1/recommendations (см. ml/README.md).
type recCompany struct {
	LegalForm      string `json:"legal_form"`
	BusinessActive bool   `json:"business_active"`
	CurrentOverdue bool   `json:"current_overdue"`
	Receipts       *int64 `json:"confirmed_monthly_receipts_kopecks"`
	Expenses       *int64 `json:"monthly_operating_expenses_kopecks"`
	Debt           *int64 `json:"known_monthly_debt_payment_kopecks"`
}

type recNeed struct {
	Purpose    string `json:"purpose"`
	Amount     *int64 `json:"amount_kopecks,omitempty"`
	TermMonths *int   `json:"term_months,omitempty"`
}

type recCandidate struct {
	ProductID     string  `json:"product_id"`
	Family        string  `json:"family"`
	Name          string  `json:"name"`
	Secured       bool    `json:"secured"`
	Revolving     *bool   `json:"revolving"`
	MinAmount     int64   `json:"min_amount_kopecks"`
	MaxAmount     int64   `json:"max_amount_kopecks"`
	PersonalLimit *int64  `json:"personal_limit_kopecks"`
	AllowedTerms  []int   `json:"allowed_terms_months"`
	AnnualRate    float64 `json:"annual_rate"`
}

type recRequest struct {
	CompanyID  string         `json:"company_id"`
	Company    recCompany     `json:"company"`
	Need       recNeed        `json:"need"`
	Candidates []recCandidate `json:"candidates"`
}

type recItem struct {
	ProductID           string  `json:"product_id"`
	Rank                int     `json:"rank"`
	ApprovalProbability float64 `json:"approval_probability"`
	Eligible            bool    `json:"eligible"`
	Badge               string  `json:"badge"`
	Hint                string  `json:"hint"`
	Reason              string  `json:"reason"`
	SuggestedAmount     int64   `json:"suggested_amount_kopecks"`
	SuggestedTermMonths int     `json:"suggested_term_months"`
}

type recResponse struct {
	ModelID           string    `json:"model_id"`
	ModelVersion      string    `json:"model_version"`
	ApprovalThreshold float64   `json:"approval_threshold"`
	Items             []recItem `json:"items"`
}

func kopecks(v *money.Kopecks) *int64 {
	if v == nil {
		return nil
	}
	x := int64(*v)
	return &x
}

func (c *Client) Recommend(ctx context.Context, in port.RecommendRequest) (port.RecommendResponse, error) {
	fin := in.Company.Financials
	req := recRequest{CompanyID: in.CompanyID,
		Company: recCompany{LegalForm: in.Company.LegalForm, BusinessActive: in.Company.BusinessActive, CurrentOverdue: in.Company.CurrentOverdue,
			Receipts: kopecks(fin.ConfirmedMonthlyReceipts), Expenses: kopecks(fin.MonthlyOperatingExpenses), Debt: kopecks(fin.KnownMonthlyDebtPayment)},
		Need:       recNeed{Purpose: in.Purpose, Amount: kopecks(in.Amount), TermMonths: in.TermMonths},
		Candidates: make([]recCandidate, 0, len(in.Candidates))}
	for _, cnd := range in.Candidates {
		req.Candidates = append(req.Candidates, recCandidate{ProductID: cnd.ProductID, Family: string(cnd.Family), Name: cnd.Name,
			Secured: cnd.Secured, Revolving: cnd.Revolving, MinAmount: int64(cnd.MinAmount), MaxAmount: int64(cnd.MaxAmount),
			PersonalLimit: kopecks(cnd.PersonalLimit), AllowedTerms: cnd.AllowedTerms, AnnualRate: cnd.AnnualRate})
	}
	var r recResponse
	if err := c.post(ctx, "/v1/recommendations", req, &r); err != nil {
		return port.RecommendResponse{}, err
	}
	if r.ModelID == "" {
		return port.RecommendResponse{}, fmt.Errorf("ML вернул несовместимый ответ: нет model_id")
	}
	out := port.RecommendResponse{ModelID: r.ModelID, ModelVersion: r.ModelVersion, ApprovalThreshold: r.ApprovalThreshold,
		Items: make([]port.RecommendedItem, 0, len(r.Items))}
	for _, it := range r.Items {
		if it.ApprovalProbability < 0 || it.ApprovalProbability > 1 {
			return port.RecommendResponse{}, fmt.Errorf("ML вернул несовместимый ответ: approval_probability вне [0,1]")
		}
		out.Items = append(out.Items, port.RecommendedItem{ProductID: it.ProductID, Rank: it.Rank, ApprovalProbability: it.ApprovalProbability,
			Eligible: it.Eligible, Badge: it.Badge, Hint: it.Hint, Reason: it.Reason,
			SuggestedAmount: money.Kopecks(it.SuggestedAmount), SuggestedTermMonths: it.SuggestedTermMonths})
	}
	return out, nil
}
