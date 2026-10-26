import type { IRecommendation } from "@entities/credit-product";

export interface IRecommendationAnswer {
  headline: string;
  reasons: string[];
}

interface ICompanyFacts {
  hasConfirmedReceipts: boolean;
}

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function explainRecommendation(
  recommendation: IRecommendation,
  facts: ICompanyFacts,
  productTitle: string,
): IRecommendationAnswer {
  const { product, purpose } = recommendation;
  const reasons: string[] = [];

  if (product.family === "credit") {
    reasons.push("Деньги нужны одной суммой под конкретную задачу.");
  } else if (product.family === "overdraft") {
    reasons.push("Расходы возникают раньше поступлений на счёт.");
  } else if (product.family === "line") {
    reasons.push("Лимит можно использовать частями в течение договора.");
  }

  if (facts.hasConfirmedReceipts) {
    reasons.push("У компании есть регулярные подтверждённые поступления.");
  }

  reasons.push(
    product.secured
      ? "Залог и его заявленную стоимость проверит кредитный специалист."
      : "Для этого продукта не нужно указывать залог.",
  );

  return {
    headline: purpose
      ? `${purpose} рассмотрите ${lowerFirst(productTitle)}.`
      : `Рассмотрите ${lowerFirst(productTitle)}.`,
    reasons,
  };
}
