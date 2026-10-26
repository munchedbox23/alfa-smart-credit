import { kopecksToRubles } from "@shared/lib";

import type { ApiProductFamily, ICreditProductDto, IPersonalOffersResponseDto } from "../api";
import type { ICreditProduct, IPersonalOffers, IRecommendation, ProductFamily } from "../model";
import { calculateCredit } from "./calculate-credit";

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
    personal_limit: personalLimit,
    limit_note: limitNote,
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
    personalLimit: personalLimit === undefined ? undefined : kopecksToRubles(personalLimit),
    limitNote,
    terms,
    rate,
    extraFields,
    hasAnnuity,
    amountLabel,
    termLabel,
  };
}

export function mapPersonalOffers(dto: IPersonalOffersResponseDto): IPersonalOffers {
  const products = dto.items.map(mapCreditProduct);
  const byId = new Map(products.map((product) => [product.id, product]));

  const recommendations = dto.recommendations.flatMap((recommendation): IRecommendation[] => {
    const product = byId.get(recommendation.product_id);

    if (!product) {
      return [];
    }

    const amount = kopecksToRubles(recommendation.suggested_amount);
    const termMonths = recommendation.suggested_term_months;

    return [
      {
        product,
        rank: recommendation.rank,
        badge: recommendation.badge,
        purpose: recommendation.purpose || undefined,
        hint: recommendation.hint || undefined,
        reason: recommendation.reason,
        amount,
        termMonths,
        monthlyPayment: product.hasAnnuity
          ? calculateCredit(amount, termMonths, product.rate).payment
          : undefined,
        approvalProbability: recommendation.approval_probability,
        eligible: recommendation.eligible,
      },
    ];
  });

  return {
    products,
    task: dto.task && {
      title: dto.task.title,
      shortTitle: dto.task.short_title,
      summary: dto.task.summary,
    },
    recommendations,
    source: dto.source === "ML" ? "ml" : "rules",
    approvalThreshold: dto.approval_threshold,
  };
}
