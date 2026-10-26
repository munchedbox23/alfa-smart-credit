import { pluralize } from "./plural";

const MONTH_FORMS = ["месяц", "месяца", "месяцев"] as const;

export function formatMonths(months: number) {
  return `${months} ${pluralize(months, MONTH_FORMS)}`;
}
