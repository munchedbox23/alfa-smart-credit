export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_ATTACHMENTS = 3;

export const CHAT_COPY = {
  client: {
    title: "Переписка с банком",
    lead: "Сообщения видят все сотрудники компании и специалисты банка.",
    empty: "Пока сообщений нет. Задайте вопрос по заявке — ответим здесь.",
    placeholder: "Напишите вопрос специалисту банка",
  },
  staff: {
    title: "Переписка с клиентом",
    lead: "Клиент видит ваши сообщения в кабинете и получает уведомление.",
    empty: "Сообщений пока нет. Начните диалог, если нужно что-то уточнить.",
    placeholder: "Сообщение клиенту",
  },
  bank: "Банк",
  attach: "Приложить файл",
  attachHint: "PDF, PNG или JPEG до 5 МБ, до трёх файлов",
  attached: "Приложенные файлы",
  removeFile: "Убрать файл",
  tooMany: "К сообщению можно приложить не больше трёх файлов",
  tooLarge: "Файл больше 5 МБ",
  newMessages: "Новые сообщения",
  send: "Отправить",
  shortcut: "Ctrl + Enter — отправить",
  error: "Не удалось загрузить переписку",
  sendError: "Сообщение не отправлено. Попробуйте ещё раз",
  retry: "Повторить",
  counter: (used: number, max: number) => `${used} / ${max}`,
} as const;
