import type { QueueGroup } from "./api";

export const QUEUE_GROUPS: readonly {
  key: QueueGroup;
  title: string;
  caption: string;
  tone: "violet" | "amber" | "blue" | "green";
}[] = [
  { key: "review", title: "Ждут решения", caption: "Нужен специалист", tone: "violet" },
  { key: "client", title: "Ждут клиента", caption: "Ответ, принятие, подпись", tone: "amber" },
  { key: "system", title: "В обработке", caption: "Проверки и выдача", tone: "blue" },
  { key: "done", title: "Закрытые", caption: "Выданные и отказанные", tone: "green" },
];

export const REVIEW_SLA_MINUTES = 8 * 60;

export const CHECK_TITLES: Record<string, string> = {
  PRODUCT_LIMITS: "Сумма и срок в границах продукта",
  BUSINESS_ACTIVE: "Бизнес действующий",
  NO_CURRENT_OVERDUE: "Нет текущей просрочки",
  FINANCIAL_DATA_COMPLETE: "Полнота финансовых сведений",
  COVERAGE_RATIO: "Покрытие платежа",
  COLLATERAL_DECLARED: "Залог заявлен клиентом",
  ML_ASSESSMENT: "Оценка модели",
  ANALYSIS_NOT_READY: "Проверки ещё не выполнены",
  ANALYSIS_IN_PROGRESS: "Проверки выполняются",
};

export const STAGE_TITLES: Record<string, string> = {
  INTAKE: "Приём заявки",
  PREPARATION: "Подготовка данных",
  CHECKS: "Проверки",
  ML: "Оценка модели",
  RULES: "Правила политики",
  FINALIZE: "Решение",
};

export const MANUAL_ROUTE_TITLES: Record<string, string> = {
  AMOUNT_ABOVE_AUTO_LIMIT: "Сумма выше порога автоматического решения",
  PRODUCT_REQUIRES_MANAGER: "Продукт рассматривает специалист",
  MISSING_FINANCIAL_DATA: "Не хватает финансовых сведений",
  NONSTANDARD_PROJECT: "Нестандартная цель",
  ML_UNAVAILABLE: "Оценка модели недоступна",
  INFO_RECEIVED: "Клиент дополнил сведения",
  MANUAL_ROUTE_LOCKED: "Заявка закреплена за специалистом",
  BUSINESS_INACTIVE: "Бизнес не ведёт деятельность",
  CURRENT_OVERDUE: "Есть текущая просрочка",
};

export const FORM_FACTS: readonly {
  key: string;
  title: string;
  kind: "text" | "money" | "number" | "months" | "flag" | "date" | "purpose" | "list";
}[] = [
  { key: "need_purpose", title: "Цель", kind: "purpose" },
  { key: "need_text", title: "Комментарий клиента", kind: "text" },
  { key: "requested_amount", title: "Запрошенная сумма", kind: "money" },
  { key: "requested_term_months", title: "Срок", kind: "months" },
  { key: "funds_needed_by", title: "Деньги нужны к", kind: "date" },
  { key: "not_urgent", title: "Срочность", kind: "flag" },
  { key: "desired_monthly_payment", title: "Желаемый платёж", kind: "money" },
  { key: "collateral_available", title: "Залог", kind: "flag" },
  { key: "collateral_type", title: "Тип залога", kind: "text" },
  { key: "estimated_collateral_value", title: "Оценка залога (со слов клиента)", kind: "money" },
  { key: "tranche_term_months", title: "Срок транша", kind: "months" },
  { key: "expected_receipt_amount", title: "Ожидаемое поступление", kind: "money" },
  { key: "expected_receipt_date", title: "Дата поступления", kind: "date" },
  { key: "confirmed_monthly_receipts", title: "Поступления в месяц (клиент)", kind: "money" },
  { key: "monthly_operating_expenses", title: "Расходы в месяц (клиент)", kind: "money" },
  { key: "known_monthly_debt_payment", title: "Платежи по кредитам (клиент)", kind: "money" },
];

export const PURPOSE_TITLES: Record<string, string> = {
  WORKING_CAPITAL: "Оборотные средства",
  CASH_GAP: "Кассовый разрыв",
  SEASONAL_PURCHASE: "Сезонная закупка",
  EQUIPMENT: "Оборудование",
  OTHER: "Другое",
};

export const REQUESTABLE_FIELDS: readonly { key: string; title: string; hint: string }[] = [
  {
    key: "confirmed_monthly_receipts",
    title: "Поступления за месяц",
    hint: "Подтверждённые поступления по всему бизнесу",
  },
  {
    key: "monthly_operating_expenses",
    title: "Операционные расходы",
    hint: "Расходы за месяц по всему бизнесу",
  },
  {
    key: "known_monthly_debt_payment",
    title: "Платежи по кредитам",
    hint: "Ежемесячные платежи по действующим обязательствам",
  },
  { key: "other_banks_monthly_inflow", title: "Поступления в других банках", hint: "За месяц" },
  { key: "cash_sales_monthly", title: "Продажи наличными", hint: "За месяц" },
  {
    key: "other_lenders_monthly_payment",
    title: "Платежи другим кредиторам",
    hint: "Включая лизинг и займы",
  },
  { key: "collateral_available", title: "Наличие залога", hint: "Есть ли обеспечение" },
  { key: "collateral_type", title: "Тип залога", hint: "Недвижимость, транспорт, оборудование" },
  {
    key: "estimated_collateral_value",
    title: "Оценочная стоимость залога",
    hint: "Со слов клиента",
  },
  { key: "actual_activity", title: "Фактическая деятельность", hint: "Чем занимается бизнес" },
  { key: "sales_channels", title: "Каналы продаж", hint: "Розница, опт, онлайн" },
];

export const EVENT_TITLES: Record<string, string> = {
  DRAFT_CREATED: "Создан черновик",
  APPLICATION_SUBMITTED: "Заявка отправлена",
  AUTO_REVIEW_STARTED: "Началась автоматическая проверка",
  ROUTED_TO_MANAGER: "Передана на ручное рассмотрение",
  ESCALATED_AFTER_TECHNICAL_ERROR: "Передана после технической ошибки",
  MANAGER_ASSIGNED: "Взята в работу",
  INFORMATION_REQUESTED: "Запрошены сведения",
  INFORMATION_PROVIDED: "Клиент ответил",
  ANALYSIS_REFRESHED: "Проверки обновлены",
  STAGE_RETRY_QUEUED: "Повтор этапа поставлен в очередь",
  APPLICATION_APPROVED: "Заявка одобрена",
  APPLICATION_REJECTED: "Принят отказ",
  OFFER_HANDED_OFF: "Условия переданы подписанту",
  OFFER_ACCEPTED: "Условия приняты",
  CONTRACT_SIGNED: "Договор подписан",
  FUNDS_DISBURSED_SIMULATED: "Выдача оформлена",
};
