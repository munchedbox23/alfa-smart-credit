package decision

import (
	"fmt"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type Outcome string

const (
	AutoApprove Outcome = "AUTO_APPROVE"
	AutoReject  Outcome = "AUTO_REJECT"
	Manual      Outcome = "MANUAL"
)

const (
	ReasonPolicyPassed         = "POLICY_PASSED"
	ReasonBusinessInactive     = "BUSINESS_INACTIVE"
	ReasonCurrentOverdue       = "CURRENT_OVERDUE"
	ReasonInsufficientCashFlow = "INSUFFICIENT_CASH_FLOW"
	ReasonMissingFinancialData = "MISSING_FINANCIAL_DATA"
	ReasonProductNeedsManager  = "PRODUCT_REQUIRES_MANAGER"
	ReasonAmountAboveAuto      = "AMOUNT_ABOVE_AUTO_LIMIT"
	ReasonNonstandardProject   = "NONSTANDARD_PROJECT"
	ReasonMLUnavailable        = "ML_UNAVAILABLE"
	ReasonAlreadyManual        = "MANUAL_ROUTE_LOCKED"
)

const (
	CheckProductLimits   = "PRODUCT_LIMITS"
	CheckBusinessActive  = "BUSINESS_ACTIVE"
	CheckNoOverdue       = "NO_CURRENT_OVERDUE"
	CheckFinancialData   = "FINANCIAL_DATA_COMPLETE"
	CheckCoverage        = "COVERAGE_RATIO"
	CheckCollateral      = "COLLATERAL_DECLARED"
	CheckMLAssessment    = "ML_ASSESSMENT"
	missingFieldReceipts = "confirmed_monthly_receipts"
	missingFieldExpenses = "monthly_operating_expenses"
	missingFieldDebt     = "known_monthly_debt_payment"
)

const coverageEpsilon = 1e-9

type Input struct {
	Snapshot domain.Snapshot
	Policy   domain.Policy

	ManualRouteLocked bool

	MLRequired bool

	Assessment *domain.Assessment
	Now        time.Time
}

type Result struct {
	Outcome       Outcome
	ReasonCode    string
	ReasonCodes   []string
	MissingFields []string
	Checks        []domain.Check
	CoverageRatio *float64
	Payment       *money.Kopecks
	Terms         *domain.ApprovedTerms
	ClientMessage string
}

func Evaluate(in Input) Result {
	s := in.Snapshot
	p := s.Product
	f := s.Form
	fin := s.Financials
	r := Result{}

	mk := func(code string, res domain.CheckResult, required bool, reason, summary string) {
		r.Checks = append(r.Checks, domain.Check{
			ApplicationID: s.ApplicationID, SnapshotID: s.ID, Code: code, Result: res,
			RequiredForApproval: required, ReasonCode: reason, SafeSummary: summary,
			Source: "DECISION_ENGINE", RulesVersion: in.Policy.Version, CheckedAt: in.Now,
		})
	}

	amount, term := money.Kopecks(0), 0
	if f.RequestedAmount != nil {
		amount = *f.RequestedAmount
	}
	if f.RequestedTermMonths != nil {
		term = *f.RequestedTermMonths
	}

	if amount >= p.MinAmount && amount <= p.MaxAmount && p.AllowsTerm(term) {
		mk(CheckProductLimits, domain.CheckPass, true, "", "Сумма и срок соответствуют продукту")
	} else {
		mk(CheckProductLimits, domain.CheckFail, true, "OUT_OF_PRODUCT_RANGE", "Сумма или срок вне диапазона продукта")
	}

	stop := ""
	if s.Company.BusinessActive {
		mk(CheckBusinessActive, domain.CheckPass, true, "", "Бизнес действующий")
	} else {
		mk(CheckBusinessActive, domain.CheckFail, true, ReasonBusinessInactive, "Бизнес не ведёт деятельность")
		stop = ReasonBusinessInactive
	}
	if !s.Company.CurrentOverdue {
		mk(CheckNoOverdue, domain.CheckPass, true, "", "Текущей просрочки нет")
	} else {
		mk(CheckNoOverdue, domain.CheckFail, true, ReasonCurrentOverdue, "Есть текущая просрочка")
		if stop == "" {
			stop = ReasonCurrentOverdue
		}
	}

	if fin.ConfirmedMonthlyReceipts == nil {
		r.MissingFields = append(r.MissingFields, missingFieldReceipts)
	}
	if fin.MonthlyOperatingExpenses == nil {
		r.MissingFields = append(r.MissingFields, missingFieldExpenses)
	}
	if fin.KnownMonthlyDebtPayment == nil {
		r.MissingFields = append(r.MissingFields, missingFieldDebt)
	}
	allCoverage := fin.Coverage == "ALL_BUSINESS"
	complete := len(r.MissingFields) == 0 && allCoverage
	if complete {
		mk(CheckFinancialData, domain.CheckPass, p.IsStandardCredit(), "", "Финансовые сведения по всему бизнесу получены")
	} else {
		mk(CheckFinancialData, domain.CheckUnknown, p.IsStandardCredit(), ReasonMissingFinancialData,
			"Не хватает финансовых сведений по всему бизнесу")
	}

	if p.Secured {
		if f.CollateralAvailable != nil && *f.CollateralAvailable && f.EstimatedCollateralValue != nil {
			mk(CheckCollateral, domain.CheckPass, false, "", "Обеспечение заявлено клиентом (не оценка банка)")
		} else {
			mk(CheckCollateral, domain.CheckUnknown, false, "COLLATERAL_NOT_DECLARED", "Обеспечение не заявлено")
		}
	}

	if p.HasAnnuity() && complete && amount > 0 && term > 0 {
		ann, err := money.CalcAnnuity(amount, term, p.AnnualRate)
		if err == nil {
			r.Payment = &ann.Monthly
			net := float64(*fin.ConfirmedMonthlyReceipts - *fin.MonthlyOperatingExpenses)
			den := float64(*fin.KnownMonthlyDebtPayment + ann.Monthly)
			if den > 0 {
				ratio := net / den
				r.CoverageRatio = &ratio
				res, reason, msg := domain.CheckPass, "", fmt.Sprintf("Покрытие %.2f не ниже %.2f", ratio, in.Policy.MinCoverageRatio)
				if ratio < in.Policy.MinCoverageRatio-coverageEpsilon {
					res, reason = domain.CheckFail, ReasonInsufficientCashFlow
					msg = fmt.Sprintf("Покрытие %.2f ниже %.2f", ratio, in.Policy.MinCoverageRatio)
				}
				mk(CheckCoverage, res, false, reason, msg)
			}
		}
	} else if p.HasAnnuity() {
		mk(CheckCoverage, domain.CheckUnknown, false, ReasonMissingFinancialData, "Расчёт покрытия невозможен без полных данных")
	}

	mlOK := in.Assessment != nil && in.Assessment.Outcome == "OK"
	switch {
	case in.Assessment != nil && in.Assessment.Outcome == "SKIPPED":
		mk(CheckMLAssessment, domain.CheckPass, false, "", "ML пропущен: режим RULES_ONLY")
	case mlOK:
		mk(CheckMLAssessment, domain.CheckPass, true, "", "Оценка получена и принята")
	case in.MLRequired:
		mk(CheckMLAssessment, domain.CheckUnknown, true, ReasonMLUnavailable, "Обязательная оценка недоступна")
	}

	manual := func(reasons ...string) Result {
		r.Outcome = Manual
		r.ReasonCodes = reasons
		if len(reasons) > 0 {
			r.ReasonCode = reasons[0]
		}
		return r
	}

	if in.ManualRouteLocked {
		return manual(ReasonAlreadyManual)
	}
	if stop != "" {
		r.Outcome, r.ReasonCode, r.ReasonCodes = AutoReject, stop, []string{stop}
		r.ClientMessage = clientMessage(stop)
		return r
	}

	var reasons []string
	if !complete {
		reasons = append(reasons, ReasonMissingFinancialData)
	}
	if !p.IsStandardCredit() || p.Route != domain.RouteAutoEligible {
		reasons = append(reasons, ReasonProductNeedsManager)
	}
	if p.IsStandardCredit() {
		if amount > in.Policy.AutoMaxAmount {
			reasons = append(reasons, ReasonAmountAboveAuto)
		}
		if f.NeedPurpose == domain.PurposeOther {
			reasons = append(reasons, ReasonNonstandardProject)
		}
	}
	if in.MLRequired && !mlOK {
		reasons = append(reasons, ReasonMLUnavailable)
	}
	if len(reasons) > 0 {
		return manual(reasons...)
	}

	if r.CoverageRatio == nil {
		return manual(ReasonMissingFinancialData)
	}
	if *r.CoverageRatio >= in.Policy.MinCoverageRatio-coverageEpsilon {
		r.Outcome, r.ReasonCode, r.ReasonCodes = AutoApprove, ReasonPolicyPassed, []string{ReasonPolicyPassed}
		r.Terms = &domain.ApprovedTerms{Amount: amount, TermMonths: term, AnnualRate: p.AnnualRate, MonthlyPayment: r.Payment}
		r.ClientMessage = clientMessage(ReasonPolicyPassed)
		return r
	}
	r.Outcome, r.ReasonCode, r.ReasonCodes = AutoReject, ReasonInsufficientCashFlow, []string{ReasonInsufficientCashFlow}
	r.ClientMessage = clientMessage(ReasonInsufficientCashFlow)
	return r
}

func clientMessage(reason string) string {
	switch reason {
	case ReasonPolicyPassed:
		return "Заявка одобрена на запрошенных условиях."
	case ReasonBusinessInactive:
		return "По данным банка бизнес сейчас не ведёт деятельность\n" +
			"Поэтому заявку по этому продукту одобрить нельзя.\n" +
			"Если данные изменились, проверьте сведения компании в профиле.\n" +
			"Изменение продукта само по себе не отменяет ограничения."
	case ReasonCurrentOverdue:
		return "По данным банка есть текущая просрочка\n" +
			"Поэтому заявку по этому продукту одобрить нельзя.\n" +
			"Если данные изменились, проверьте сведения компании в профиле.\n" +
			"Изменение продукта само по себе не отменяет ограничения."
	case ReasonInsufficientCashFlow:
		return "Текущего свободного денежного потока недостаточно\n" +
			"По переданным сведениям платёж создаёт слишком большую нагрузку на бизнес.\n" +
			"Если сведения о расходах или обязательствах неверны, проверьте их в профиле.\n" +
			"Изменение продукта само по себе не отменяет ограничения."
	}
	return ""
}

func ApprovalBlockers(checks []domain.Check, currentSnapshotID string) []string {
	var out []string
	seen := 0
	for _, c := range checks {
		if c.SnapshotID != currentSnapshotID {
			continue
		}
		seen++
		if c.RequiredForApproval && c.Result != domain.CheckPass {
			out = append(out, c.Code)
		}
	}
	if seen == 0 {
		return []string{"ANALYSIS_NOT_READY"}
	}
	return out
}
