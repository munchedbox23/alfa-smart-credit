import type { ApplicationPurpose, ProcessingStage } from "./model/types";

export const APPLICATION_PURPOSE_LABELS: Record<ApplicationPurpose, string> = {
  WORKING_CAPITAL: "Оборотные средства",
  CASH_GAP: "Кассовый разрыв",
  SEASONAL_PURCHASE: "Сезонная закупка",
  EQUIPMENT: "Оборудование",
  OTHER: "Другое",
};

export const APPLICATION_PURPOSES = Object.keys(APPLICATION_PURPOSE_LABELS) as ApplicationPurpose[];

export const COLLATERAL_TYPES = [
  "Коммерческая недвижимость",
  "Транспорт",
  "Оборудование",
  "Товарные запасы",
] as const;

export const PROCESSING_STAGE_COPY: Record<ProcessingStage, { tag: string; title: string }> = {
  INTAKE: { tag: "Приём заявки", title: "Сохраняем заявку и переданные сведения" },
  PREPARATION: { tag: "Подготовка данных", title: "Собираем сведения компании для проверок" },
  CHECKS: {
    tag: "Автоматические проверки",
    title: "Проверяем полноту сведений и условия продукта",
  },
  ML: { tag: "Анализ данных", title: "Оцениваем заявку по данным компании" },
  RULES: { tag: "Автоматические проверки", title: "Применяем правила выбранного продукта" },
  FINALIZE: { tag: "Решение", title: "Формируем решение по заявке" },
};

export const DEFAULT_PROCESSING_STAGE: ProcessingStage = "CHECKS";
