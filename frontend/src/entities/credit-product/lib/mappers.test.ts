import type { ICreditProductDto, IPersonalOffersResponseDto } from "../api";
import { mapPersonalOffers } from "./mappers";

const product: ICreditProductDto = {
  product_id: "credit_unsecured",
  family: "CREDIT",
  name: "Бизнес-кредит без залога",
  description: "На оборудование",
  secured: false,
  min_amount: "10000000",
  max_amount: "3000000000",
  personal_limit: "500000000",
  allowed_terms_months: [12, 24],
  annual_rate: 20,
  route: "AUTO_ELIGIBLE",
  extra_fields: [],
  has_annuity: true,
  amount_label: "Сумма кредита",
  term_label: "Срок кредита",
  demo: true,
};

const recommendation = {
  product_id: "credit_unsecured",
  rank: 1,
  badge: "Под задачу",
  reason: "Вероятность одобрения 98%.",
  suggested_amount: "120000000",
  suggested_term_months: 24,
};

describe("mapPersonalOffers", () => {
  it("keeps ML probability and source", () => {
    const dto: IPersonalOffersResponseDto = {
      items: [product],
      recommendations: [{ ...recommendation, approval_probability: 0.98, eligible: true }],
      source: "ML",
      approval_threshold: 0.5,
    };
    const offers = mapPersonalOffers(dto);

    expect(offers.source).toBe("ml");
    expect(offers.approvalThreshold).toBe(0.5);
    expect(offers.recommendations[0]).toMatchObject({
      amount: 1_200_000,
      termMonths: 24,
      approvalProbability: 0.98,
      eligible: true,
    });
  });

  it("falls back to rules without probability", () => {
    const offers = mapPersonalOffers({ items: [product], recommendations: [recommendation] });

    expect(offers.source).toBe("rules");
    expect(offers.recommendations[0].approvalProbability).toBeUndefined();
    expect(offers.recommendations[0].eligible).toBeUndefined();
  });

  it("drops recommendations for unknown products", () => {
    const offers = mapPersonalOffers({
      items: [product],
      recommendations: [{ ...recommendation, product_id: "missing" }],
      source: "ML",
    });

    expect(offers.recommendations).toHaveLength(0);
  });
});
