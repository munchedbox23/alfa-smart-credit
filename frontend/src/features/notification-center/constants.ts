import type { UiIconName } from "@shared/assets";

export type NotificationTone = "mint" | "peach" | "sand" | "lilac";

interface IKindPresentation {
  icon: UiIconName;
  tone: NotificationTone;
}

export const KIND_PRESENTATION: Record<string, IKindPresentation> = {
  INFO_REQUESTED: { icon: "warning", tone: "sand" },
  DECISION_APPROVED: { icon: "check", tone: "mint" },
  DECISION_COUNTER: { icon: "scale", tone: "lilac" },
  DECISION_REJECTED: { icon: "close", tone: "peach" },
  SIGNATURE_HANDOFF: { icon: "key", tone: "lilac" },
  OFFER_ACCEPTED: { icon: "check", tone: "mint" },
  CONTRACT_SIGNED: { icon: "check", tone: "mint" },
  DISBURSED: { icon: "check", tone: "mint" },
  BANK_MESSAGE: { icon: "message", tone: "lilac" },
  CLIENT_MESSAGE: { icon: "message", tone: "lilac" },
  RIGHTS_CHANGED: { icon: "users", tone: "lilac" },
  INVITATION_ACCEPTED: { icon: "users", tone: "mint" },
  REVIEW_QUEUED: { icon: "inbox", tone: "sand" },
  CLIENT_ANSWERED: { icon: "message", tone: "mint" },
  TECHNICAL_FAILURE: { icon: "warning", tone: "peach" },
};

export const DEFAULT_PRESENTATION: IKindPresentation = { icon: "bell", tone: "lilac" };

export const NOTIFICATION_COPY = {
  title: "Уведомления",
  readAll: "Прочитать все",
  empty: "Пока ничего нового. Здесь появятся запросы банка, решения по заявкам и новости о выдаче.",
  emptyStaff: "Пока ничего нового. Здесь появятся новые заявки на рассмотрение и ответы клиентов.",
  error: "Не удалось загрузить уведомления",
  retry: "Повторить",
  importantOnly: "Только важные",
  mail: "Почта",
  importantHint: "Скрыть второстепенные уведомления",
  newer: "Новее",
  older: "Раньше",
  noUnread: "Уведомления: нет новых",
  unread: (count: number) => `Уведомления: непрочитанных ${count}`,
  unreadMark: "Новое: ",
} as const;

export const MAIL_COPY = {
  title: "Уведомления на почту",
  lead: "Важные уведомления можно дублировать письмом. В письме нет сумм и данных компании — только напоминание и ссылка в кабинет.",
  email: "Адрес почты",
  enable: "Дублировать важные уведомления на почту",
  unavailable: "На этом стенде отправка почты не настроена: адрес сохранится, письма не уйдут.",
  note: "Адрес не подтверждается письмом: укажите свой.",
  save: "Сохранить",
  cancel: "Отмена",
  saved: "Сохранено",
} as const;
