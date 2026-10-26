import type { IFaqItem } from "@widgets/faq";

import type { IProcessStep } from "./types";

export const INITIAL_PRODUCT_FAMILY = "credit" as const;

export const FEATURED_PRODUCT_ID = "credit_unsecured";

export const PROCESS_STEPS: readonly IProcessStep[] = [
  { title: "Оцените условия", description: "Продукты и расчёт" },
  { title: "Заполните заявку", description: "Вход и данные компании" },
  { title: "Следите за решением", description: "Этапы и уточнения" },
  { title: "Примите предложение", description: "Подписание и выдача" },
];

export const FAQ_ITEMS: readonly IFaqItem[] = [
  {
    question: "Кто может подать заявку?",
    answer:
      "ИП или представитель компании, которая уже обслуживается в банке. После входа используются известные сведения о бизнесе.",
  },
  {
    question: "Расчёт на сайте означает одобрение?",
    answer:
      "Нет. Калькулятор показывает предварительный платёж по введённым параметрам. Банк проверяет заявку и определяет итоговые условия отдельно.",
  },
  {
    question: "Нужно ли заново заполнять реквизиты?",
    answer:
      "Известные банку сведения предзаполняются. В заявке нужно проверить их и указать потребность в финансировании.",
  },
  {
    question: "Как узнать, что происходит с заявкой?",
    answer:
      "В кабинете доступны текущий статус, этапы рассмотрения и запросы менеджера. Ответить на уточнение можно в карточке заявки.",
  },
];
