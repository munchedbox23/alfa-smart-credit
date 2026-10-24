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
