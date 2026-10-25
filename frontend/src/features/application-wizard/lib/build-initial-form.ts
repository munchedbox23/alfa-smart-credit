import type { IApplicationForm } from "@entities/credit-application";
import { COLLATERAL_TYPES } from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import { addDays, toDateInputValue } from "@shared/lib";

import {
  DEFAULT_TRANCHE_MONTHS,
  EXPECTED_RECEIPT_IN_DAYS,
  FUNDS_NEEDED_IN_DAYS,
} from "../constants";

interface IParams {
  product: ICreditProduct;
  amount?: number;
  term?: number;
  taskTitle?: string;
  now?: Date;
}

export function hasExtraField(product: ICreditProduct, field: string) {
  return product.extraFields.includes(field);
}

export function isSimpleProduct(product: ICreditProduct) {
  return product.hasAnnuity && !product.secured;
}

export function buildInitialForm(params: IParams): IApplicationForm {
  const { product, amount, term, taskTitle, now = new Date() } = params;
  const requestedAmount = amount ?? product.personalLimit ?? product.minAmount;
  const requestedTerm =
    term !== undefined && product.terms.includes(term) ? term : product.terms[0];

  return {
    needPurpose: product.family === "overdraft" ? "CASH_GAP" : "WORKING_CAPITAL",
    needText: isSimpleProduct(product) ? taskTitle : undefined,
    requestedAmount: Math.min(requestedAmount, product.personalLimit ?? product.maxAmount),
    requestedTermMonths: requestedTerm,
    fundsNeededBy: toDateInputValue(addDays(FUNDS_NEEDED_IN_DAYS, now)),
    notUrgent: false,
    collateralAvailable: hasExtraField(product, "collateral_available") ? true : undefined,
    collateralType: hasExtraField(product, "collateral_type") ? COLLATERAL_TYPES[0] : undefined,
    trancheTermMonths: hasExtraField(product, "tranche_term_months")
      ? DEFAULT_TRANCHE_MONTHS
      : undefined,
    expectedReceiptAmount: hasExtraField(product, "expected_receipt_amount")
      ? Math.min(requestedAmount, product.maxAmount)
      : undefined,
    expectedReceiptDate: hasExtraField(product, "expected_receipt_date")
      ? toDateInputValue(addDays(EXPECTED_RECEIPT_IN_DAYS, now))
      : undefined,
  };
}
