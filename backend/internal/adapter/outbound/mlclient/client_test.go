package mlclient

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func TestRecommendSendsContractAndParsesItems(t *testing.T) {
	var got recRequest
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/recommendations" || r.Method != http.MethodPost {
			t.Errorf("unexpected %s %s", r.Method, r.URL.Path)
		}
		if err := json.NewDecoder(r.Body).Decode(&got); err != nil {
			t.Fatal(err)
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"model_id": "showcase-ranker-demo", "model_version": "2026.10.26", "approval_threshold": 0.5,
			"items": []map[string]any{{"product_id": "credit_unsecured", "rank": 1, "approval_probability": 0.98, "eligible": true,
				"badge": "Под задачу", "hint": "Для закупки", "reason": "ok", "suggested_amount_kopecks": 120000000, "suggested_term_months": 24}},
		})
	}))
	defer srv.Close()

	limit := money.Kopecks(500_000_000)
	receipts := money.Kopecks(300_000_000)
	amount := money.Kopecks(120_000_000)
	term := 24
	c := New(srv.URL, time.Second)
	resp, err := c.Recommend(context.Background(), port.RecommendRequest{CompanyID: "c1",
		Company: domain.Company{LegalForm: "ООО", BusinessActive: true, Financials: domain.Financials{ConfirmedMonthlyReceipts: &receipts}},
		Purpose: domain.PurposeSeasonal, Amount: &amount, TermMonths: &term,
		Candidates: []port.RecommendCandidate{{ProductID: "credit_unsecured", Family: domain.FamilyCredit, MinAmount: 10_000_000,
			MaxAmount: 3_000_000_000, PersonalLimit: &limit, AllowedTerms: []int{12, 24}, AnnualRate: 20}}})
	if err != nil {
		t.Fatal(err)
	}
	if got.Need.Purpose != "SEASONAL_PURCHASE" || got.Need.Amount == nil || *got.Need.Amount != 120000000 || *got.Need.TermMonths != 24 {
		t.Fatalf("need = %+v", got.Need)
	}
	if got.Company.Receipts == nil || *got.Company.Receipts != 300000000 || got.Company.Expenses != nil {
		t.Fatalf("company = %+v", got.Company)
	}
	if len(got.Candidates) != 1 || got.Candidates[0].PersonalLimit == nil || *got.Candidates[0].PersonalLimit != 500000000 || got.Candidates[0].Family != "CREDIT" {
		t.Fatalf("candidates = %+v", got.Candidates)
	}
	if resp.ModelID != "showcase-ranker-demo" || resp.ApprovalThreshold != 0.5 || len(resp.Items) != 1 {
		t.Fatalf("resp = %+v", resp)
	}
	it := resp.Items[0]
	if it.ProductID != "credit_unsecured" || it.ApprovalProbability != 0.98 || !it.Eligible || it.SuggestedAmount != 120_000_000 || it.SuggestedTermMonths != 24 {
		t.Fatalf("item = %+v", it)
	}
}

func TestRecommendRejectsBadResponses(t *testing.T) {
	cases := map[string]http.HandlerFunc{
		"status": func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusBadGateway) },
		"no model": func(w http.ResponseWriter, _ *http.Request) {
			_, _ = w.Write([]byte(`{"items":[]}`))
		},
		"probability": func(w http.ResponseWriter, _ *http.Request) {
			_, _ = w.Write([]byte(`{"model_id":"m","items":[{"product_id":"x","approval_probability":1.5}]}`))
		},
		"garbage": func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte(`not json`)) },
	}
	for name, h := range cases {
		t.Run(name, func(t *testing.T) {
			srv := httptest.NewServer(h)
			defer srv.Close()
			if _, err := New(srv.URL, time.Second).Recommend(context.Background(), port.RecommendRequest{}); err == nil {
				t.Fatal("expected error")
			}
		})
	}
}
