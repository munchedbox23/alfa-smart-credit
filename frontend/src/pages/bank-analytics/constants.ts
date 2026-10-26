export const PERIODS = [7, 30, 90] as const;

export const OUTCOME_TITLES: Record<string, string> = {
  APPROVED: "одобрено",
  REJECTED: "отказано",
};

export const STATUS_TITLES: Record<string, string> = {
  SUBMITTED: "Принята",
  AUTO_REVIEW: "Автопроверка",
  MANUAL_REVIEW: "Ручное рассмотрение",
  WAITING_FOR_CLIENT: "Ждёт клиента",
  APPROVED: "Одобрена",
  REJECTED: "Отказ",
};
