import { kopecksToRubles, rublesToKopecks } from "@shared/lib";

import type {
  IApplicationFormDto,
  IApplicationListItemDto,
  IApprovedTermsDto,
  ICreditApplicationDto,
} from "../api/types";
import type {
  IApplicationForm,
  IApplicationListItem,
  IApprovedTerms,
  ICreditApplication,
} from "../model/types";

function toRubles(value?: string) {
  return value === undefined ? undefined : kopecksToRubles(value);
}

function toKopecks(value?: number) {
  return value === undefined ? undefined : rublesToKopecks(value);
}

export function mapApplicationForm(dto: IApplicationFormDto): IApplicationForm {
  return {
    needPurpose: dto.need_purpose as IApplicationForm["needPurpose"],
    needText: dto.need_text,
    requestedAmount: toRubles(dto.requested_amount),
    requestedTermMonths: dto.requested_term_months,
    fundsNeededBy: dto.funds_needed_by,
    notUrgent: dto.not_urgent,
    desiredMonthlyPayment: toRubles(dto.desired_monthly_payment),
    collateralAvailable: dto.collateral_available,
    collateralType: dto.collateral_type,
    estimatedCollateralValue: toRubles(dto.estimated_collateral_value),
    trancheTermMonths: dto.tranche_term_months,
    expectedReceiptAmount: toRubles(dto.expected_receipt_amount),
    expectedReceiptDate: dto.expected_receipt_date,
    confirmedMonthlyReceipts: toRubles(dto.confirmed_monthly_receipts),
    monthlyOperatingExpenses: toRubles(dto.monthly_operating_expenses),
    knownMonthlyDebtPayment: toRubles(dto.known_monthly_debt_payment),
  };
}

export function toApplicationFormDto(form: Partial<IApplicationForm>): IApplicationFormDto {
  const dto: IApplicationFormDto = {
    need_purpose: form.needPurpose,
    need_text: form.needText,
    requested_amount: toKopecks(form.requestedAmount),
    requested_term_months: form.requestedTermMonths,
    funds_needed_by: form.fundsNeededBy,
    not_urgent: form.notUrgent,
    desired_monthly_payment: toKopecks(form.desiredMonthlyPayment),
    collateral_available: form.collateralAvailable,
    collateral_type: form.collateralType,
    estimated_collateral_value: toKopecks(form.estimatedCollateralValue),
    tranche_term_months: form.trancheTermMonths,
    expected_receipt_amount: toKopecks(form.expectedReceiptAmount),
    expected_receipt_date: form.expectedReceiptDate,
    confirmed_monthly_receipts: toKopecks(form.confirmedMonthlyReceipts),
    monthly_operating_expenses: toKopecks(form.monthlyOperatingExpenses),
    known_monthly_debt_payment: toKopecks(form.knownMonthlyDebtPayment),
  };

  return Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  ) as IApplicationFormDto;
}

function mapTerms(dto: IApprovedTermsDto): IApprovedTerms {
  return {
    amount: kopecksToRubles(dto.amount),
    termMonths: dto.term_months,
    annualRate: dto.annual_rate,
    monthlyPayment: toRubles(dto.monthly_payment),
    productId: dto.product_id,
    productName: dto.product_name,
  };
}

export function mapApplicationListItem(dto: IApplicationListItemDto): IApplicationListItem {
  return {
    id: dto.id,
    number: dto.number,
    title: dto.title,
    product: dto.product,
    requestedAmount: toRubles(dto.requested_amount),
    requestedTermMonths: dto.requested_term_months,
    status: dto.status,
    version: dto.application_version,
    submittedAt: dto.submitted_at,
    updatedAt: dto.updated_at,
    disbursementStatus: dto.disbursement_status,
    handedOff: dto.handed_off ?? false,
  };
}

export function mapCreditApplication(dto: ICreditApplicationDto): ICreditApplication {
  const { decision, disbursement, open_information_request: request } = dto;

  return {
    id: dto.id,
    number: dto.number,
    product: dto.product,
    status: dto.status,
    version: dto.application_version,
    processing: dto.processing,
    form: mapApplicationForm(dto.form),
    fieldErrors: dto.field_errors.map(({ field, message }) => ({ field, message })),
    amountLabel: dto.amount_label,
    termLabel: dto.term_label,
    monthlyPayment: toRubles(dto.annuity?.monthly_payment),
    submittedAt: dto.submitted_at,
    statusChangedAt: dto.status_changed_at,
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
    availableActions: dto.available_actions,
    infoRequest: request && {
      id: request.id,
      requestedFields: request.requested_fields,
      message: request.message,
      createdAt: request.created_at,
    },
    decision: decision && {
      outcome: decision.outcome,
      clientExplanation: decision.client_explanation,
      approvedTerms: decision.approved_terms && mapTerms(decision.approved_terms),
      differences: decision.differences ?? [],
      decidedAt: decision.decided_at,
    },
    disbursement: disbursement && {
      status: disbursement.status,
      terms: mapTerms(disbursement.terms),
      handOff: disbursement.hand_off && {
        signer: {
          id: disbursement.hand_off.signer.id,
          fullName: disbursement.hand_off.signer.full_name,
          position: disbursement.hand_off.signer.position,
        },
        by: {
          id: disbursement.hand_off.by.id,
          fullName: disbursement.hand_off.by.full_name,
          position: disbursement.hand_off.by.position,
        },
        at: disbursement.hand_off.at,
      },
      signedBy: disbursement.signed_by && {
        id: disbursement.signed_by.id,
        fullName: disbursement.signed_by.full_name,
        position: disbursement.signed_by.position,
      },
      acceptedAt: disbursement.accepted_at,
      signedAt: disbursement.signed_at,
      disbursedAt: disbursement.disbursed_at,
      schedule: disbursement.schedule && {
        nextPaymentDate: disbursement.schedule.next_payment_date,
        monthlyPayment: kopecksToRubles(disbursement.schedule.monthly_payment),
        totalPayment: kopecksToRubles(disbursement.schedule.total_payment),
        overpayment: kopecksToRubles(disbursement.schedule.overpayment),
        months: disbursement.schedule.months,
        rows: disbursement.schedule.rows.map((row) => ({
          number: row.number,
          date: row.date,
          payment: kopecksToRubles(row.payment),
          principal: kopecksToRubles(row.principal),
          interest: kopecksToRubles(row.interest),
          balance: kopecksToRubles(row.balance),
        })),
      },
    },
  };
}
