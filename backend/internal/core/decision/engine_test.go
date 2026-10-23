package decision

import (
	"math"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func k(r int64) *money.Kopecks { v := money.Kopecks(r * 100); return &v }

func snapshot(amount int64, term int, active bool, receipts, expenses, debt *money.Kopecks) domain.Snapshot {
	amt := money.Kopecks(amount * 100)
	return domain.Snapshot{ID: "s1", ApplicationID: "a1",
		Form:    domain.Form{NeedPurpose: domain.PurposeWorkingCapital, RequestedAmount: &amt, RequestedTermMonths: &term},
		Company: domain.Company{BusinessActive: active},
		Financials: domain.Financials{ConfirmedMonthlyReceipts: receipts, MonthlyOperatingExpenses: expenses,
			KnownMonthlyDebtPayment: debt, Coverage: "ALL_BUSINESS"},
		Product: domain.Product{ID: "p", Family: domain.FamilyCredit, MinAmount: 10000000, MaxAmount: 3000000000,
			AllowedTerms: []int{12, 24, 36}, AnnualRate: 20, Route: domain.RouteAutoEligible}}
}

var pol = domain.Policy{Version: "v", AutoMaxAmount: 500000000, MinCoverageRatio: 1.2}

func eval(s domain.Snapshot, locked bool) Result {
	return Evaluate(Input{Snapshot: s, Policy: pol, ManualRouteLocked: locked, Now: time.Unix(0, 0)})
}

func TestCoverageBoundary(t *testing.T) {

	s := snapshot(1_200_000, 24, true, k(3_000_000), k(2_000_000), k(200_000))
	if r := eval(s, false); r.Outcome != AutoApprove || r.ReasonCode != ReasonPolicyPassed {
		t.Fatalf("got %+v", r)
	}

	den := float64(*k(200_000)) + 6107496
	net := money.Kopecks(math.Ceil(den * 1.2))
	s = snapshot(1_200_000, 24, true, k(0), k(0), k(200_000))
	s.Financials.ConfirmedMonthlyReceipts = &net
	zero := money.Kopecks(0)
	s.Financials.MonthlyOperatingExpenses = &zero
	if r := eval(s, false); r.Outcome != AutoApprove {
		t.Fatalf("1.2 boundary: %+v", r.CoverageRatio)
	}
	s = snapshot(3_000_000, 24, true, k(1_100_000), k(1_000_000), k(0))
	if r := eval(s, false); r.Outcome != AutoReject || r.ReasonCode != ReasonInsufficientCashFlow {
		t.Fatalf("got %+v", r)
	}
}

func TestUnknownIsNotZero(t *testing.T) {
	s := snapshot(2_000_000, 24, true, k(2_300_000), nil, k(100_000))
	r := eval(s, false)
	if r.Outcome != Manual || r.ReasonCode != ReasonMissingFinancialData || len(r.MissingFields) != 1 || r.MissingFields[0] != "monthly_operating_expenses" {
		t.Fatalf("got %+v", r)
	}

	s = snapshot(2_000_000, 24, true, k(2_300_000), k(1_000_000), nil)
	if r := eval(s, false); r.Outcome != Manual {
		t.Fatalf("got %+v", r)
	}
}

func TestStopFactorsAndManualLock(t *testing.T) {
	s := snapshot(600_000, 12, false, k(1_800_000), k(1_200_000), k(100_000))
	if r := eval(s, false); r.Outcome != AutoReject || r.ReasonCode != ReasonBusinessInactive {
		t.Fatalf("got %+v", r)
	}

	if r := eval(s, true); r.Outcome != Manual {
		t.Fatalf("locked: %+v", r)
	}
	foundFail := false
	for _, c := range eval(s, true).Checks {
		if c.Code == CheckBusinessActive && c.Result == domain.CheckFail {
			foundFail = true
		}
	}
	if !foundFail {
		t.Fatal("stop factor must stay visible as a failed check")
	}
}

func TestRoutingRules(t *testing.T) {
	big := snapshot(10_000_000, 36, true, k(5_000_000), k(3_400_000), k(300_000))
	if r := eval(big, false); r.Outcome != Manual || r.ReasonCode != ReasonAmountAboveAuto {
		t.Fatalf("big: %+v", r)
	}
	other := snapshot(1_200_000, 24, true, k(3_000_000), k(2_000_000), k(200_000))
	other.Form.NeedPurpose = domain.PurposeOther
	if r := eval(other, false); r.Outcome != Manual || r.ReasonCode != ReasonNonstandardProject {
		t.Fatalf("other: %+v", r)
	}
	line := snapshot(1_200_000, 12, true, k(3_000_000), k(2_000_000), k(200_000))
	line.Product.Family, line.Product.Route = domain.FamilyCreditLine, domain.RouteManagerOnly
	if r := eval(line, false); r.Outcome != Manual || r.ReasonCode != ReasonProductNeedsManager || r.Payment != nil {
		t.Fatalf("line: %+v", r)
	}
	mlReq := snapshot(1_200_000, 24, true, k(3_000_000), k(2_000_000), k(200_000))
	r := Evaluate(Input{Snapshot: mlReq, Policy: pol, MLRequired: true, Now: time.Unix(0, 0)})
	if r.Outcome != Manual || r.ReasonCode != ReasonMLUnavailable {
		t.Fatalf("ml missing must not reject: %+v", r)
	}
}

func TestApprovalBlockers(t *testing.T) {
	cs := []domain.Check{
		{SnapshotID: "old", Code: "A", Result: domain.CheckFail, RequiredForApproval: true},
		{SnapshotID: "new", Code: "B", Result: domain.CheckPass, RequiredForApproval: true},
		{SnapshotID: "new", Code: "C", Result: domain.CheckUnknown, RequiredForApproval: true},
		{SnapshotID: "new", Code: "D", Result: domain.CheckFail, RequiredForApproval: false},
	}
	if b := ApprovalBlockers(cs, "new"); len(b) != 1 || b[0] != "C" {
		t.Fatalf("blockers = %v", b)
	}
	if b := ApprovalBlockers(cs, "none"); len(b) != 1 || b[0] != "ANALYSIS_NOT_READY" {
		t.Fatalf("blockers = %v", b)
	}
}
