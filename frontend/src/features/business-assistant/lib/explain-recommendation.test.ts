import type { IRecommendation } from "@entities/credit-product";

import { explainRecommendation } from "./explain-recommendation";

function recommendation(overrides: Partial<IRecommendation["product"]> = {}): IRecommendation {
  return {
    product: {
      id: "credit_unsecured",
      family: "credit",
      name: "Бизнес-кредит без залога",
      description: "",
      secured: false,
      minAmount: 100_000,
      maxAmount: 30_000_000,
      terms: [12, 24],
      rate: 20,
      route: "AUTO_ELIGIBLE",
      extraFields: [],
      hasAnnuity: true,
      amountLabel: "Сумма кредита",
      termLabel: "Срок кредита",
      demo: true,
      ...overrides,
    },
    rank: 1,
    badge: "Под задачу",
    purpose: "Для разовой закупки",
    reason: "",
    amount: 1_200_000,
    termMonths: 24,
  };
}

describe("explainRecommendation", () => {
  test("explains an unsecured credit by facts the user can see", () => {
    const answer = explainRecommendation(
      recommendation(),
      { hasConfirmedReceipts: true },
      "Бизнес-кредит без залога",
    );

    expect(answer.headline).toBe("Для разовой закупки рассмотрите бизнес-кредит без залога.");
    expect(answer.reasons).toEqual([
      "Деньги нужны одной суммой под конкретную задачу.",
      "У компании есть регулярные подтверждённые поступления.",
      "Для этого продукта не нужно указывать залог.",
    ]);
  });

  test("does not invent receipts and mentions collateral review", () => {
    const answer = explainRecommendation(
      recommendation({ secured: true }),
      { hasConfirmedReceipts: false },
      "Кредит с залогом",
    );

    expect(answer.reasons).toHaveLength(2);
    expect(answer.reasons.join(" ")).not.toContain("подтверждённые поступления");
    expect(answer.reasons[1]).toContain("Залог");
  });
});
