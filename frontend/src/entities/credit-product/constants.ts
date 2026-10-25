import type { ProductFamily } from "./model/types";

export const PRODUCT_FAMILY_ORDER: readonly ProductFamily[] = [
  "credit",
  "line",
  "overdraft",
  "card",
];

export const PRODUCT_FAMILY_LABELS: Record<ProductFamily, string> = {
  credit: "Кредиты",
  line: "Кредитные линии",
  overdraft: "Овердрафт",
  card: "Бизнес-карта",
};

interface IProductTitles {
  showcase: string;
  form: string;
}

const PRODUCT_TITLES: Record<string, IProductTitles> = {
  credit_unsecured: { showcase: "Кредит без залога", form: "Бизнес-кредит без залога" },
  credit_secured: { showcase: "Кредит с залогом", form: "Бизнес-кредит с залогом" },
  line_revolving_unsecured: { showcase: "Кредитная линия", form: "Кредитная линия без залога" },
  line_revolving_secured: { showcase: "Линия с залогом", form: "Кредитная линия с залогом" },
  line_nonrevolving_secured: {
    showcase: "Невозобновляемая линия",
    form: "Невозобновляемая линия с залогом",
  },
  overdraft: { showcase: "Овердрафт", form: "Овердрафт" },
  business_card: { showcase: "Бизнес-карта", form: "Бизнес-кредитная карта" },
};

export function getProductTitle(product: { id: string; name: string }, kind: keyof IProductTitles) {
  return PRODUCT_TITLES[product.id]?.[kind] ?? product.name;
}
