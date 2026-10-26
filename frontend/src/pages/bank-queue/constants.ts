import type { QueueGroup } from "@entities/staff-application";

export const QUEUE_COPY = {
  title: "Заявки",
  lead: "Очередь малого и микробизнеса. Сверху те, что ждут дольше всех.",
  leadSorted: "Заявки в выбранном порядке.",
  search: "Номер, компания или ИНН",
  mine: "Мои заявки",
  sort: "Порядок",
  size: "На странице",
  updates: "В очереди есть изменения",
  showUpdates: "Показать",
  loadError: "Не удалось загрузить очередь",
  retry: "Повторить",
  overdue: (count: number) => `Просрочено: ${count}`,
  claim: "Взять в работу",
  claiming: "Беру…",
  unassigned: "Не назначена",
  you: "Вы",
  columns: {
    application: "Заявка",
    company: "Компания",
    terms: "Сумма и срок",
    status: "Статус",
    owner: "Ответственный",
    waiting: "В статусе",
  },
  unread: (count: number) => `Сообщений: ${count}`,
  technical: "Сбой проверки",
  sla: (hours: number) => `SLA ${hours} ч`,
  shown: (from: number, to: number, total: number) => `${from}–${to} из ${total}`,
  prev: "Назад",
  next: "Далее",
  empty: {
    nothing: "Заявок пока нет",
    nothingText: "Как только клиенты начнут подавать заявки, они появятся здесь.",
    search: "По запросу ничего не найдено",
    searchText: "Проверьте номер, название компании или ИНН.",
    group: "В этой группе пусто",
    groupText: "Загляните в другую группу или смените фильтр.",
    review: "Все заявки рассмотрены",
    reviewText: "Новые заявки на ручное рассмотрение появятся здесь и в уведомлениях.",
  },
} as const;

export const SORT_OPTIONS = [
  { value: "default", label: "Сначала те, что ждут дольше" },
  { value: "newest", label: "Сначала новые" },
  { value: "amount_desc", label: "По сумме" },
  { value: "number_desc", label: "Номер: по убыванию" },
  { value: "number_asc", label: "Номер: по возрастанию" },
] as const;

export const PAGE_SIZES = [20, 50, 100] as const;

export const DEFAULT_GROUP: QueueGroup = "review";
export const SEARCH_DEBOUNCE_MS = 300;
