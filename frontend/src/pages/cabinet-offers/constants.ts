import type { ProductFamily } from "@entities/credit-product";

export const OFFERS_COPY = {
  eyebrow: "Персональный подбор",
  description:
    "Общие продукты превращаются в подбор с учётом задачи, финансов и сведений компании.",
  action: "Подготовить заявку",
  assistantTitle: "Почему эти варианты подходят вашей задаче?",
  assistantDescription:
    "Ассистент объяснит подбор на данных компании и сравнит способы финансирования.",
  assistantAction: "Объяснить подбор",
  footnote:
    "Состав, порядок и предварительные параметры индивидуальны. Это не одобрение и не обещание лимита.",
  catalog: "Общая линейка продуктов →",
  error: "Не удалось загрузить подбор",
  retry: "Повторить",
  fallbackBadge: "Доступно вам",
  mlFootnote:
    "Оценка шансов предварительная: её строит демонстрационная модель по данным компании. Это не решение банка и не обещание.",
  chanceHigh: "Высокие шансы одобрения",
  chanceFair: "Шансы одобрения есть",
  manualReview: "Нужна проверка менеджера",
} as const;

export const FAMILY_BACKGROUNDS: Record<ProductFamily, string> = {
  credit: "var(--cabinet-tone-peach)",
  overdraft: "var(--cabinet-tone-teal)",
  line: "var(--cabinet-tone-lilac)",
  card: "var(--cabinet-tone-sand)",
};

export const FALLBACK_LIMIT = 3;
