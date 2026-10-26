import type { RecommendedAction } from "@entities/staff-application";

export const CASE_COPY = {
  back: "Очередь",
  loading: "Загружаем заявку…",
  notFound: "Заявка не найдена. Возможно, она ещё не отправлена или относится к другой компании.",
  loadError: "Не удалось загрузить заявку",
  retry: "Повторить",
  claim: "Взять в работу",
  claiming: "Беру в работу…",
  retryStage: "Повторить этап проверки",
  retrying: "Запускаю…",
  technical: "Автоматическая проверка завершилась ошибкой. Можно повторить этап.",
  assignedTo: (name: string) => `Ведёт ${name}`,
  assignedToYou: "Ведёте вы",
  unassigned: "Не назначена",
  facts: {
    title: "Заявка клиента",
    company: "Компания",
    limit: "Персональный лимит",
  },
  offer: {
    title: "Предложение клиенту",
    amount: "Сумма",
    term: "Срок",
    rate: "Ставка",
    payment: "Платёж",
    status: {
      OFFER_PENDING: "Ждёт ответа клиента",
      OFFER_ACCEPTED: "Принято, ждёт подписи",
      SIGNED: "Подписано, готовится выдача",
      DISBURSED: "Деньги выданы (демо)",
    } as Record<string, string>,
    handOff: (from: string, to: string) => `${from} передал(а) подписание: ${to}`,
    signedBy: (name: string) => `Подписал(а): ${name}`,
  },
  journal: {
    title: "Журнал",
    empty: "Событий пока нет",
    more: (count: number) => `Показать все события (${count})`,
    less: "Свернуть",
    internal: "служебное",
  },
} as const;

export const DECISION_COPY = {
  title: "Решение",
  recommendation: "Рекомендация системы",
  advisory: "Система советует, решение остаётся за специалистом",
  rules: (fired: number, total: number, version: string) =>
    `Правила ${version} · сработало ${fired} из ${total}`,
  approve: "Одобрить",
  counter: "Другие условия",
  info: "Запросить данные",
  reject: "Отказать",
  needClaim: "Сначала возьмите заявку в работу",
  noRight: "Решения принимает андеррайтер. Вы можете запросить сведения и вести переписку.",
  notMine: (name: string) => `Заявку ведёт ${name}`,
  waiting: "Ждём ответ клиента: решение станет доступно после ответа.",
  blocked: "Одобрить пока нельзя — не выполнены обязательные проверки:",
  decided: {
    approved: "Одобрено",
    rejected: "Отказано",
    auto: "автоматически правилами",
    byStaff: "специалистом",
    override: "вопреки рекомендации системы",
    comment: "Обоснование",
    explanation: "Что видит клиент",
    policy: (version: string) => `Правила ${version}`,
  },
  terms: {
    product: "Продукт",
    amount: "Сумма",
    term: "Срок",
    rate: "Ставка",
    payment: "Платёж в месяц",
  },
} as const;

export const ACTION_TITLES: Record<RecommendedAction, string> = {
  APPROVE: "Одобрить на запрошенных условиях",
  COUNTER_OFFER: "Предложить другие условия",
  REJECT: "Отказать",
  REQUEST_INFO: "Запросить сведения",
};

export const ACTION_TONES: Record<RecommendedAction, "green" | "violet" | "red" | "amber"> = {
  APPROVE: "green",
  COUNTER_OFFER: "violet",
  REJECT: "red",
  REQUEST_INFO: "amber",
};

export const ADVICE_KIND_TITLES = {
  STOP: { title: "Стоп-фактор", tone: "red" },
  RISK: { title: "Риск", tone: "red" },
  CHECK: { title: "Проверить", tone: "amber" },
  ASK: { title: "Запросить", tone: "blue" },
  OPTION: { title: "Вариант условий", tone: "green" },
  INFO: { title: "К сведению", tone: "neutral" },
} as const;

export interface IReasonPreset {
  value: string;
  label: string;
  explanation: string;
}

export const APPROVE_REASONS: readonly IReasonPreset[] = [
  {
    value: "POLICY_PASSED",
    label: "Условия политики выполнены",
    explanation:
      "Заявка одобрена на запрошенных условиях: платёж укладывается в возможности бизнеса.",
  },
  {
    value: "MANAGER_APPROVED",
    label: "Решение специалиста",
    explanation: "Заявка одобрена по итогам рассмотрения специалистом банка.",
  },
];

export const COUNTER_REASONS: readonly IReasonPreset[] = [
  {
    value: "COUNTER_COVERAGE",
    label: "Платёж выше возможностей бизнеса",
    explanation:
      "Платёж по запрошенным условиям превышает свободный денежный поток компании. Мы подобрали условия, при которых платёж остаётся комфортным.",
  },
  {
    value: "COUNTER_LIMIT",
    label: "Сумма выше персонального лимита",
    explanation:
      "Запрошенная сумма выше лимита, который банк назначил компании по этому продукту. Предлагаем сумму в пределах лимита.",
  },
  {
    value: "COUNTER_OTHER",
    label: "Другая причина",
    explanation: "",
  },
];

export const REJECT_REASONS: readonly IReasonPreset[] = [
  {
    value: "INSUFFICIENT_CASH_FLOW",
    label: "Недостаточный денежный поток",
    explanation:
      "Текущего свободного денежного потока недостаточно для платежа по заявке. Если сведения о расходах или обязательствах изменились, обновите их и подайте заявку снова.",
  },
  {
    value: "BUSINESS_INACTIVE",
    label: "Бизнес не ведёт деятельность",
    explanation:
      "По данным банка бизнес сейчас не ведёт деятельность, поэтому заявку одобрить нельзя.",
  },
  {
    value: "CURRENT_OVERDUE",
    label: "Есть текущая просрочка",
    explanation:
      "По данным банка есть текущая просрочка. После её погашения вы сможете подать заявку снова.",
  },
  {
    value: "RISK_POLICY",
    label: "Риск выше допустимого",
    explanation: "По итогам рассмотрения риск по заявке выше допустимого для этого продукта.",
  },
  { value: "OTHER", label: "Другая причина", explanation: "" },
];

export const INFO_REASONS: readonly IReasonPreset[] = [
  { value: "NEED_FINANCIALS", label: "Нужны финансовые сведения", explanation: "" },
  { value: "NEED_COLLATERAL", label: "Нужны сведения о залоге", explanation: "" },
  { value: "NEED_CLARIFICATION", label: "Нужно уточнение", explanation: "" },
];

export const DIALOG_COPY = {
  cancel: "Отмена",
  reason: "Причина",
  clientExplanation: "Что увидит клиент",
  clientHint: "Текст появится в кабинете клиента и в уведомлении.",
  internalComment: "Внутреннее обоснование",
  internalHint: "Клиент его не видит.",
  overrideTitle: "Решение расходится с рекомендацией системы",
  overrideText: (title: string) =>
    `Система рекомендует: ${title.toLowerCase()}. Чтобы продолжить, опишите обоснование — оно сохранится в журнале решения.`,
  approve: {
    title: "Одобрить заявку",
    lead: "Клиент получит предложение на запрошенных условиях и сможет принять его в кабинете.",
    submit: "Одобрить заявку",
  },
  counter: {
    title: "Предложить другие условия",
    lead: "Клиент увидит сравнение «вы запросили» и «банк предлагает», а также ваше объяснение.",
    submit: "Отправить условия",
    product: "Продукт",
    productHint:
      "Можно предложить продукт того же семейства, по которому у компании есть персональное предложение.",
    amount: "Сумма",
    term: "Срок",
    options: "Подставить вариант",
    coverageOk: (ratio: string) => `Покрытие ${ratio} — проходит политику`,
    coverageBad: (ratio: string, threshold: string) => `Покрытие ${ratio} ниже порога ${threshold}`,
    payment: "Платёж в месяц",
    limits: (min: string, max: string) => `От ${min} до ${max}`,
    sameAsRequested: "Условия совпадают с запрошенными — выберите «Одобрить».",
  },
  reject: {
    title: "Отказать по заявке",
    lead: "Клиент увидит причину и подсказку, что можно сделать дальше.",
    submit: "Отказать",
  },
  info: {
    title: "Запросить данные у клиента",
    lead: "Клиент получит уведомление и форму ответа. Пока запрос открыт, решение недоступно.",
    fields: "Какие сведения нужны",
    message: "Сообщение клиенту",
    submit: "Отправить запрос",
    needFields: "Выберите хотя бы одно поле",
  },
} as const;
