package domain

import (
	"bytes"
	"encoding/json"
	"fmt"
	"sort"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const (
	PurposeWorkingCapital = "WORKING_CAPITAL"
	PurposeCashGap        = "CASH_GAP"
	PurposeSeasonal       = "SEASONAL_PURCHASE"
	PurposeEquipment      = "EQUIPMENT"
	PurposeOther          = "OTHER"
)

var Purposes = []string{PurposeWorkingCapital, PurposeCashGap, PurposeSeasonal, PurposeEquipment, PurposeOther}

type Form struct {
	NeedPurpose           string         `json:"need_purpose,omitempty"`
	RequestedAmount       *money.Kopecks `json:"requested_amount,omitempty"`
	RequestedTermMonths   *int           `json:"requested_term_months,omitempty"`
	FundsNeededBy         string         `json:"funds_needed_by,omitempty"`
	NotUrgent             *bool          `json:"not_urgent,omitempty"`
	DesiredMonthlyPayment *money.Kopecks `json:"desired_monthly_payment,omitempty"`
	BusinessDescription   string         `json:"business_description,omitempty"`
	NeedText              string         `json:"need_text,omitempty"`

	CollateralAvailable      *bool          `json:"collateral_available,omitempty"`
	CollateralType           string         `json:"collateral_type,omitempty"`
	EstimatedCollateralValue *money.Kopecks `json:"estimated_collateral_value,omitempty"`
	GuarantorAvailable       *bool          `json:"guarantor_available,omitempty"`
	TrancheTermMonths        *int           `json:"tranche_term_months,omitempty"`
	ExpectedReceiptAmount    *money.Kopecks `json:"expected_receipt_amount,omitempty"`
	ExpectedReceiptDate      string         `json:"expected_receipt_date,omitempty"`
	AssetCost                *money.Kopecks `json:"asset_cost,omitempty"`
	OwnContribution          *money.Kopecks `json:"own_contribution,omitempty"`
	PeakMonths               []int          `json:"peak_months,omitempty"`
	ActualActivity           string         `json:"actual_activity,omitempty"`
	SalesChannels            []string       `json:"sales_channels,omitempty"`

	ConfirmedMonthlyReceipts   *money.Kopecks `json:"confirmed_monthly_receipts,omitempty"`
	MonthlyOperatingExpenses   *money.Kopecks `json:"monthly_operating_expenses,omitempty"`
	KnownMonthlyDebtPayment    *money.Kopecks `json:"known_monthly_debt_payment,omitempty"`
	OtherBanksMonthlyInflow    *money.Kopecks `json:"other_banks_monthly_inflow,omitempty"`
	CashSalesMonthly           *money.Kopecks `json:"cash_sales_monthly,omitempty"`
	OtherLendersMonthlyPayment *money.Kopecks `json:"other_lenders_monthly_payment,omitempty"`
}

var RequestableFields = map[string]bool{
	"confirmed_monthly_receipts": true, "monthly_operating_expenses": true,
	"known_monthly_debt_payment": true, "other_banks_monthly_inflow": true,
	"cash_sales_monthly": true, "other_lenders_monthly_payment": true,
	"asset_cost": true, "own_contribution": true,
	"expected_receipt_amount": true, "expected_receipt_date": true, "peak_months": true,
	"collateral_available": true, "collateral_type": true,
	"estimated_collateral_value": true, "guarantor_available": true,
	"actual_activity": true, "sales_channels": true,
}

func (f Form) Merge(patch Form) (Form, error) {
	base, err := json.Marshal(f)
	if err != nil {
		return f, err
	}
	over, err := json.Marshal(patch)
	if err != nil {
		return f, err
	}
	var a, b map[string]json.RawMessage
	if err := json.Unmarshal(base, &a); err != nil {
		return f, err
	}
	if err := json.Unmarshal(over, &b); err != nil {
		return f, err
	}
	for k, v := range b {
		a[k] = v
	}
	merged, err := json.Marshal(a)
	if err != nil {
		return f, err
	}
	var out Form
	if err := json.Unmarshal(merged, &out); err != nil {
		return f, err
	}
	return out, nil
}

func ParseFormValues(values map[string]json.RawMessage) (Form, []string, error) {
	raw, err := json.Marshal(values)
	if err != nil {
		return Form{}, nil, err
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	var f Form
	if err := dec.Decode(&f); err != nil {
		return Form{}, nil, fmt.Errorf("invalid values: %w", err)
	}
	keys := make([]string, 0, len(values))
	for k := range values {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return f, keys, nil
}

func OverlayFinancials(base Financials, f Form) Financials {
	out := base
	declared := false
	if f.ConfirmedMonthlyReceipts != nil {
		out.ConfirmedMonthlyReceipts, declared = f.ConfirmedMonthlyReceipts, true
	}
	if f.MonthlyOperatingExpenses != nil {
		out.MonthlyOperatingExpenses, declared = f.MonthlyOperatingExpenses, true
	}
	if f.KnownMonthlyDebtPayment != nil {
		out.KnownMonthlyDebtPayment, declared = f.KnownMonthlyDebtPayment, true
	}
	if declared {
		out.Source = "CLIENT_DECLARED+" + base.Source
	}
	return out
}

func (f Form) Keys() []string {
	b, err := json.Marshal(f)
	if err != nil {
		return nil
	}
	var m map[string]json.RawMessage
	if json.Unmarshal(b, &m) != nil {
		return nil
	}
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}
