export const COMPANY_COPY = {
  profileBadge: "Профиль банка + реестр",
  registrationStatus: "Действующая организация",
  requisitesNote: "Уже получены · только просмотр",
  labels: {
    status: "Регистрационный статус",
    activity: "Основная деятельность",
    requisites: "Реквизиты, адрес, руководитель",
    inn: "ИНН",
    region: "Регион",
    registration: "Дата регистрации",
  },
  finance: {
    title: "Финансовая картина",
    receipts: "Поступления в этом банке",
    source: "Источник",
    notRevenue: "Это не обязательно вся выручка бизнеса.",
    confirmed: "Данные по всему бизнесу уже подтверждены ранее:",
    changed: "Изменилось финансовое положение?",
    noData: "нет данных",
  },
  access: {
    representativeTitle: "Вы — представитель",
    signerTitle: "Вы — подписант",
    submit: "Подготовить и подать заявку",
    respond: "Ответить на запрос банка",
    sign: "Принять условия и подписать",
    note: "Полномочия получены из профиля обслуживания. Выбор должности не даёт дополнительных прав.",
  },
} as const;

export const FINANCIAL_SOURCE_LABELS: Record<string, string> = {
  BANK_ACCOUNTS_SYNTHETIC: "банковские операции",
};

export const DEFAULT_FINANCIAL_SOURCE = "данные банка";
