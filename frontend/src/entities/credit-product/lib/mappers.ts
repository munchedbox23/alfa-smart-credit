import { kopecksToRubles } from "@shared/lib";

import type { ApiProductFamily, ICreditProductDto } from "../api";
import type { ICreditProduct, ProductFamily } from "../model";

const PRODUCT_FAMILY_MAP: Record<ApiProductFamily, ProductFamily> = {
  CREDIT: "credit",
  CREDIT_LINE: "line",
  OVERDRAFT: "overdraft",
  BUSINESS_CARD: "card",
};

export function mapCreditProduct(product: ICreditProductDto): ICreditProduct {
  const {
    product_id: id,
    family,
    min_amount: minAmount,
    max_amount: maxAmount,
    allowed_terms_months: terms,
    annual_rate: rate,
    extra_fields: extraFields,
    has_annuity: hasAnnuity,
    amount_label: amountLabel,
    term_label: termLabel,
    ...rest
  } = product;

  return {
    ...rest,
    id,
    family: PRODUCT_FAMILY_MAP[family],
    minAmount: kopecksToRubles(minAmount),
    maxAmount: kopecksToRubles(maxAmount),
    terms,
    rate,
    extraFields,
    hasAnnuity,
    amountLabel,
    termLabel,
  };
}
