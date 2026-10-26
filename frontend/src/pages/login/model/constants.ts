export type LoginTab = "client" | "staff";

export const LOGIN_TABS: readonly { id: LoginTab; label: string }[] = [
  { id: "client", label: "Я клиент" },
  { id: "staff", label: "Я сотрудник" },
];

export const CLIENT_BENEFITS = [
  "Реквизиты компании уже заполнены",
  "Все заявки и документы под рукой",
  "Понятный статус и следующие действия",
] as const;

export const SAMPLE_QUEUE = [
  {
    initial: "П",
    company: "ООО «Пекарня Маяк»",
    details: "1 200 000 ₽ · требуется решение",
    status: "На проверке",
    tone: "peach",
  },
  {
    initial: "В",
    company: "ООО «Вертикаль»",
    details: "10 000 000 ₽ · новый запрос",
    status: "Не взята",
    tone: "grey",
  },
  {
    initial: "А",
    company: "ИП Анна Смирнова",
    details: "2 000 000 ₽ · получен ответ",
    status: "Есть ответ",
    tone: "violet",
  },
] as const;
