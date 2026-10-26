package decision

import (
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func adviceFor(s domain.Snapshot, limit money.Kopecks) Advice {
	res := Evaluate(Input{Snapshot: s, Policy: pol, ManualRouteLocked: true, Now: time.Unix(0, 0)})
	return Advise(AdviceInput{Snapshot: s, Policy: pol, Checks: res.Checks, PersonalLimit: limit})
}

func kop(r int64) money.Kopecks { return money.Kopecks(r * 100) }

func codes(a Advice) map[string]AdviceItem {
	out := map[string]AdviceItem{}
	for _, it := range a.Items {
		out[it.Code] = it
	}
	return out
}

func TestAdviceApprovesWhenEverythingPasses(t *testing.T) {
	a := adviceFor(snapshot(1_200_000, 24, true, k(3_000_000), k(2_000_000), k(200_000)), kop(5_000_000))
	if a.Recommendation.Action != ActionApprove || a.Recommendation.Terms == nil || a.Recommendation.Terms.Amount != kop(1_200_000) {
		t.Fatalf("advice = %+v", a)
	}
	if a.Recommendation.Terms.MonthlyPayment == nil || *a.Recommendation.Terms.MonthlyPayment != 6107496 {
		t.Fatalf("payment = %+v", a.Recommendation.Terms)
	}
}

func TestAdviceStopFactorsLeadToRejection(t *testing.T) {
	a := adviceFor(snapshot(1_200_000, 24, false, k(3_000_000), k(2_000_000), k(200_000)), kop(5_000_000))
	if a.Recommendation.Action != ActionReject {
		t.Fatalf("advice = %+v", a)
	}
	it, ok := codes(a)["BUSINESS_INACTIVE"]
	if !ok || it.Kind != AdviceStop || len(it.Because) < 2 {
		t.Fatalf("items = %+v", a.Items)
	}
}

func TestAdviceAsksForMissingFinancials(t *testing.T) {
	a := adviceFor(snapshot(2_000_000, 24, true, k(2_300_000), nil, nil), kop(5_000_000))
	if a.Recommendation.Action != ActionRequestInfo || len(a.Recommendation.Fields) != 2 {
		t.Fatalf("advice = %+v", a)
	}
	it := codes(a)["FINANCIAL_DATA_MISSING"]
	if it.Kind != AdviceAsk || len(it.Fields) != 2 {
		t.Fatalf("item = %+v", it)
	}
}

func TestAdviceCounterTermsPassThePolicy(t *testing.T) {
	s := snapshot(10_000_000, 12, true, k(3_000_000), k(2_000_000), k(200_000))
	a := adviceFor(s, kop(10_000_000))
	if a.Recommendation.Action != ActionCounter || a.Recommendation.Terms == nil {
		t.Fatalf("advice = %+v", a)
	}
	got := a.Recommendation.Terms
	ann, _ := money.CalcAnnuity(got.Amount, got.TermMonths, got.AnnualRate)
	ratio := float64(kop(1_000_000)) / float64(kop(200_000)+ann.Monthly)
	if ratio < pol.MinCoverageRatio-1e-9 || (got.Amount == kop(10_000_000) && got.TermMonths == 12) {
		t.Fatalf("terms = %+v ratio=%.3f", got, ratio)
	}
	options := 0
	for _, it := range a.Items {
		if it.Kind == AdviceOption {
			options++
			if it.Terms == nil {
				t.Fatalf("у варианта должны быть условия: %+v", it)
			}
		}
	}
	if options == 0 {
		t.Fatal("ожидались варианты условий")
	}
}

func TestAdviceLowersAmountToPersonalLimit(t *testing.T) {
	s := snapshot(10_000_000, 36, true, k(5_000_000), k(3_400_000), k(300_000))
	a := adviceFor(s, kop(6_000_000))
	if a.Recommendation.Action != ActionCounter || a.Recommendation.Terms.Amount > kop(6_000_000) {
		t.Fatalf("advice = %+v", a)
	}
	if _, ok := codes(a)["ABOVE_PERSONAL_LIMIT"]; !ok {
		t.Fatalf("items = %+v", a.Items)
	}
}

func TestAdviceRejectsWhenNothingFits(t *testing.T) {
	s := snapshot(3_000_000, 24, true, k(1_100_000), k(1_000_000), k(200_000))
	a := adviceFor(s, kop(5_000_000))
	if a.Recommendation.Action != ActionReject || a.Recommendation.Terms != nil {
		t.Fatalf("advice = %+v", a)
	}
}

func TestDiscrepanciesBetweenClientAndBank(t *testing.T) {
	s := snapshot(1_200_000, 24, true, k(3_000_000), k(2_000_000), k(200_000))
	s.Company.Financials = domain.Financials{ConfirmedMonthlyReceipts: k(2_000_000), MonthlyOperatingExpenses: k(2_000_000), KnownMonthlyDebtPayment: k(200_000)}
	s.Form.ConfirmedMonthlyReceipts = k(3_000_000)
	s.Form.MonthlyOperatingExpenses = k(2_000_000)
	d := Discrepancies(s)
	if len(d) != 1 || d[0].Field != "confirmed_monthly_receipts" || d[0].DifferencePercent == nil || *d[0].DifferencePercent != 50 {
		t.Fatalf("discrepancies = %+v", d)
	}
	if a := adviceFor(s, kop(5_000_000)); codes(a)["DECLARED_DIFFERS"].Kind != AdviceCheck {
		t.Fatalf("items = %+v", a.Items)
	}
}

func TestRubFormatting(t *testing.T) {
	for in, want := range map[money.Kopecks]string{0: "0 ₽", 120000000: "1 200 000 ₽", 99: "1 ₽", -500000: "−5 000 ₽"} {
		if got := Rub(in); got != want {
			t.Errorf("Rub(%d) = %q, want %q", in, got, want)
		}
	}
}
