import { COLLATERAL_TYPES } from "@entities/credit-application";

export type FieldKind = "money" | "date" | "boolean" | "text" | "select" | "list";

export interface IRequestableField {
  label: string;
  kind: FieldKind;
  heading?: string;
  requiresCoverage?: boolean;
  options?: readonly string[];
  placeholder?: string;
}

export const REQUESTABLE_FIELDS: Record<string, IRequestableField> = {
  confirmed_monthly_receipts: {
    label: "Поступления · ₽ / месяц",
    kind: "money",
    heading: "Нужны поступления за последние 6 месяцев",
    requiresCoverage: true,
  },
  monthly_operating_expenses: {
    label: "Операционные расходы · ₽ / месяц",
    kind: "money",
    heading: "Нужны расходы за последние 6 месяцев",
    requiresCoverage: true,
  },
  known_monthly_debt_payment: {
    label: "Платежи по кредитам · ₽ / месяц",
    kind: "money",
    heading: "Нужны платежи по кредитам",
    requiresCoverage: true,
  },
  other_banks_monthly_inflow: {
    label: "Поступления в других банках · ₽ / месяц",
    kind: "money",
    requiresCoverage: true,
  },
  cash_sales_monthly: {
    label: "Продажи за наличные · ₽ / месяц",
    kind: "money",
    requiresCoverage: true,
  },
  other_lenders_monthly_payment: {
    label: "Платежи другим кредиторам · ₽ / месяц",
    kind: "money",
    requiresCoverage: true,
  },
  asset_cost: { label: "Стоимость оборудования · ₽", kind: "money" },
  own_contribution: { label: "Собственный взнос · ₽", kind: "money" },
  expected_receipt_amount: { label: "Ожидаемое поступление · ₽", kind: "money" },
  expected_receipt_date: { label: "Дата поступления", kind: "date" },
  collateral_available: { label: "Есть обеспечение", kind: "boolean" },
  collateral_type: { label: "Тип залога", kind: "select", options: COLLATERAL_TYPES },
  estimated_collateral_value: { label: "Заявленная стоимость залога · ₽", kind: "money" },
  guarantor_available: { label: "Есть поручитель", kind: "boolean" },
  actual_activity: { label: "Чем занимается бизнес сейчас", kind: "text" },
  sales_channels: {
    label: "Каналы продаж",
    kind: "list",
    placeholder: "Например: розница, интернет-магазин",
  },
  peak_months: {
    label: "Месяцы пикового спроса",
    kind: "list",
    placeholder: "Номера месяцев через запятую, например: 11, 12",
  },
};

export const RESPONSE_COPY = {
  badge: "Запрос кредитного специалиста",
  fallbackHeading: "Банку нужны дополнительные сведения",
  periodHint: "по всему бизнесу",
  coverage: "Подтверждаю период и полный охват бизнеса",
  submit: "Отправить ответ",
  required: "Заполните поле",
  confirmRequired: "Подтвердите период и полный охват бизнеса",
  failure: "Не удалось отправить ответ. Попробуйте ещё раз.",
} as const;
