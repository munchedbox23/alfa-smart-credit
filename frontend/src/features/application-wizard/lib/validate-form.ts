import type { IApplicationForm } from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import { addDays, formatRubles, toDateInputValue } from "@shared/lib";

import { EXPECTED_RECEIPT_MAX_DAYS, WIZARD_COPY } from "../constants";
import { hasExtraField } from "./build-initial-form";

export type FormErrors = Partial<Record<keyof IApplicationForm, string>>;

const { errors: COPY } = WIZARD_COPY;

function validateAmount(form: IApplicationForm, product: ICreditProduct, errors: FormErrors) {
  const limit = product.personalLimit ?? product.maxAmount;
  const amount = form.requestedAmount;

  if (amount === undefined || amount <= 0) {
    errors.requestedAmount = COPY.required;
  } else if (amount < product.minAmount) {
    errors.requestedAmount = `${COPY.amountBelow} — ${formatRubles(product.minAmount)}`;
  } else if (amount > limit) {
    errors.requestedAmount = `${COPY.amountAbove} — ${formatRubles(limit)}`;
  }
}

function validateDates(form: IApplicationForm, errors: FormErrors, today: string) {
  if (!form.notUrgent) {
    if (!form.fundsNeededBy) {
      errors.fundsNeededBy = COPY.date;
    } else if (form.fundsNeededBy < today) {
      errors.fundsNeededBy = COPY.pastDate;
    }
  }
}

function validateExtras(
  form: IApplicationForm,
  product: ICreditProduct,
  errors: FormErrors,
  today: string,
  now: Date,
) {
  if (hasExtraField(product, "collateral_type") && form.collateralAvailable) {
    if (!form.collateralType) {
      errors.collateralType = COPY.required;
    }
    if (!form.estimatedCollateralValue || form.estimatedCollateralValue <= 0) {
      errors.estimatedCollateralValue = COPY.required;
    }
  }

  if (hasExtraField(product, "expected_receipt_amount")) {
    if (!form.expectedReceiptAmount || form.expectedReceiptAmount <= 0) {
      errors.expectedReceiptAmount = COPY.required;
    }
    const latest = toDateInputValue(addDays(EXPECTED_RECEIPT_MAX_DAYS, now));

    if (!form.expectedReceiptDate) {
      errors.expectedReceiptDate = COPY.required;
    } else if (form.expectedReceiptDate <= today || form.expectedReceiptDate > latest) {
      errors.expectedReceiptDate = COPY.receiptWindow;
    }
  }
}

export function validateForm(
  form: IApplicationForm,
  product: ICreditProduct,
  now: Date = new Date(),
): FormErrors {
  const errors: FormErrors = {};
  const today = toDateInputValue(now);

  if (!form.needPurpose) {
    errors.needPurpose = COPY.purpose;
  }
  validateAmount(form, product, errors);

  if (form.requestedTermMonths === undefined || !product.terms.includes(form.requestedTermMonths)) {
    errors.requestedTermMonths = COPY.term;
  }

  validateDates(form, errors, today);
  validateExtras(form, product, errors, today, now);

  return errors;
}

const SNAKE_TO_FIELD: Record<string, keyof IApplicationForm> = {
  need_purpose: "needPurpose",
  need_text: "needText",
  requested_amount: "requestedAmount",
  requested_term_months: "requestedTermMonths",
  funds_needed_by: "fundsNeededBy",
  not_urgent: "notUrgent",
  desired_monthly_payment: "desiredMonthlyPayment",
  collateral_available: "collateralAvailable",
  collateral_type: "collateralType",
  estimated_collateral_value: "estimatedCollateralValue",
  tranche_term_months: "trancheTermMonths",
  expected_receipt_amount: "expectedReceiptAmount",
  expected_receipt_date: "expectedReceiptDate",
};

export function mapServerErrors(fieldErrors: readonly { field: string; message: string }[]) {
  const errors: FormErrors = {};

  for (const { field, message } of fieldErrors) {
    const key = SNAKE_TO_FIELD[field];

    if (key) {
      errors[key] = message;
    }
  }

  return errors;
}
