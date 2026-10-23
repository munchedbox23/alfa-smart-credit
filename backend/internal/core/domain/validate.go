package domain

import (
	"fmt"
	"time"
	"unicode/utf8"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const dateLayout = "2006-01-02"

type ValidateInput struct {
	Product Product

	Limit  money.Kopecks
	Policy Policy
	Now    time.Time

	Final bool
}

func fe(field, code, msg string) FieldError {
	return FieldError{Field: field, Code: code, Message: msg}
}

func has(list []string, s string) bool {
	for _, v := range list {
		if v == s {
			return true
		}
	}
	return false
}

func ValidateForm(in ValidateInput, f Form) []FieldError {
	var out []FieldError
	add := func(field, code, msg string) { out = append(out, fe(field, code, msg)) }
	p := in.Product
	required := func(set bool, field string) {
		if in.Final && !set {
			add(field, "required", "Заполните поле")
		}
	}
	posMoney := func(v *money.Kopecks, field string) {
		if v != nil && *v <= 0 {
			add(field, "invalid", "Сумма должна быть больше нуля")
		}
	}

	if f.NeedPurpose != "" && !has(Purposes, f.NeedPurpose) {
		add("need_purpose", "invalid", "Выберите цель из списка")
	}
	required(f.NeedPurpose != "", "need_purpose")

	required(f.RequestedAmount != nil, "requested_amount")
	if f.RequestedAmount != nil {
		switch a := *f.RequestedAmount; {
		case a <= 0:
			add("requested_amount", "invalid", "Сумма должна быть больше нуля")
		case a < p.MinAmount:
			add("requested_amount", "below_min", fmt.Sprintf("Минимум для продукта — %s ₽", p.MinAmount.Rubles0()))
		case a > in.Limit:
			add("requested_amount", "above_max", fmt.Sprintf("Максимум для вас — %s ₽", in.Limit.Rubles0()))
		}
	}

	required(f.RequestedTermMonths != nil, "requested_term_months")
	if f.RequestedTermMonths != nil {
		if *f.RequestedTermMonths < 1 {
			add("requested_term_months", "invalid", "Срок — целое число месяцев от 1")
		} else if !p.AllowsTerm(*f.RequestedTermMonths) {
			add("requested_term_months", "term_not_allowed", fmt.Sprintf("Для продукта доступны сроки: %v мес.", p.AllowedTerms))
		}
	}

	notUrgent := f.NotUrgent != nil && *f.NotUrgent
	if notUrgent && f.FundsNeededBy != "" {
		add("funds_needed_by", "conflict", "Укажите либо дату, либо «не срочно»")
	}
	if f.FundsNeededBy != "" {
		if _, err := time.Parse(dateLayout, f.FundsNeededBy); err != nil {
			add("funds_needed_by", "invalid", "Дата в формате ГГГГ-ММ-ДД")
		}
	}
	if in.Final && !notUrgent && f.FundsNeededBy == "" {
		add("funds_needed_by", "required", "Укажите дату или отметьте «не срочно»")
	}

	posMoney(f.DesiredMonthlyPayment, "desired_monthly_payment")
	for field, v := range map[string]string{"business_description": f.BusinessDescription, "need_text": f.NeedText} {
		if utf8.RuneCountInString(v) > 1000 {
			add(field, "too_long", "Не более 1000 символов")
		}
	}

	notApplicable := func(field string, set bool) {
		if set && !has(p.ExtraFields, field) {
			add(field, "not_applicable", "Поле не относится к выбранному продукту")
		}
	}
	notApplicable("collateral_available", f.CollateralAvailable != nil)
	notApplicable("collateral_type", f.CollateralType != "")
	notApplicable("estimated_collateral_value", f.EstimatedCollateralValue != nil)
	notApplicable("tranche_term_months", f.TrancheTermMonths != nil)
	notApplicable("expected_receipt_amount", f.ExpectedReceiptAmount != nil)
	notApplicable("expected_receipt_date", f.ExpectedReceiptDate != "")

	if has(p.ExtraFields, "collateral_available") {
		required(f.CollateralAvailable != nil, "collateral_available")
		if f.CollateralAvailable != nil && !*f.CollateralAvailable && p.Secured {
			add("collateral_available", "collateral_required", "Для продукта с залогом нужно обеспечение")
		}
		if f.CollateralAvailable != nil && *f.CollateralAvailable {
			required(f.CollateralType != "", "collateral_type")
			required(f.EstimatedCollateralValue != nil, "estimated_collateral_value")
		}
		posMoney(f.EstimatedCollateralValue, "estimated_collateral_value")
	}
	if has(p.ExtraFields, "tranche_term_months") {
		required(f.TrancheTermMonths != nil, "tranche_term_months")
		if f.TrancheTermMonths != nil {
			max := in.Policy.MaxTrancheTermMonths
			if *f.TrancheTermMonths < 1 || *f.TrancheTermMonths > max {
				add("tranche_term_months", "out_of_range", fmt.Sprintf("Срок транша — от 1 до %d мес.", max))
			} else if f.RequestedTermMonths != nil && *f.TrancheTermMonths > *f.RequestedTermMonths {
				add("tranche_term_months", "exceeds_contract", "Срок транша не больше срока договора")
			}
		}
	}
	if has(p.ExtraFields, "expected_receipt_amount") {
		required(f.ExpectedReceiptAmount != nil, "expected_receipt_amount")
		posMoney(f.ExpectedReceiptAmount, "expected_receipt_amount")
		required(f.ExpectedReceiptDate != "", "expected_receipt_date")
		if f.ExpectedReceiptDate != "" {
			d, err := time.Parse(dateLayout, f.ExpectedReceiptDate)
			today := in.Now.UTC().Truncate(24 * time.Hour)
			switch {
			case err != nil:
				add("expected_receipt_date", "invalid", "Дата в формате ГГГГ-ММ-ДД")
			case !d.After(today):
				add("expected_receipt_date", "not_in_future", "Поступление должно быть позже сегодняшнего дня")
			case d.After(today.AddDate(0, 0, in.Policy.MaxReceiptDays)):
				add("expected_receipt_date", "too_far", fmt.Sprintf("Не позднее %d дней", in.Policy.MaxReceiptDays))
			}
		}
	}
	posMoney(f.AssetCost, "asset_cost")
	posMoney(f.OwnContribution, "own_contribution")
	for _, v := range []struct {
		n string
		m *money.Kopecks
	}{
		{"confirmed_monthly_receipts", f.ConfirmedMonthlyReceipts},
		{"monthly_operating_expenses", f.MonthlyOperatingExpenses},
		{"known_monthly_debt_payment", f.KnownMonthlyDebtPayment},
		{"other_banks_monthly_inflow", f.OtherBanksMonthlyInflow},
		{"cash_sales_monthly", f.CashSalesMonthly},
		{"other_lenders_monthly_payment", f.OtherLendersMonthlyPayment},
	} {
		if v.m != nil && *v.m < 0 {
			add(v.n, "invalid", "Сумма не может быть отрицательной")
		}
	}
	return out
}
