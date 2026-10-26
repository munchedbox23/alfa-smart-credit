import type { IStaffCase, ITerms } from "@entities/staff-application";

export type StepState = "done" | "current" | "pending" | "skipped" | "failed";

export interface IPipelineStep {
  key: string;
  title: string;
  caption: string;
  state: StepState;
}

const REVIEW_STATUSES = new Set(["MANUAL_REVIEW", "WAITING_FOR_CLIENT"]);

export function buildPipeline(item: IStaffCase): IPipelineStep[] {
  const steps: IPipelineStep[] = [
    { key: "submitted", title: "Подана", caption: "Принята банком", state: "done" },
    { key: "auto", title: "Автопроверка", caption: "Правила и данные", state: "pending" },
    { key: "review", title: "Рассмотрение", caption: "Специалист банка", state: "pending" },
    { key: "decision", title: "Решение", caption: "Одобрение или отказ", state: "pending" },
    { key: "offer", title: "Условия", caption: "Ответ клиента", state: "pending" },
    { key: "sign", title: "Подпись", caption: "Договор", state: "pending" },
    { key: "issued", title: "Выдача", caption: "Деньги на счёте", state: "pending" },
  ];
  const set = (index: number, state: StepState, caption?: string) => {
    steps[index] = { ...steps[index], state, caption: caption ?? steps[index].caption };
  };

  switch (item.status) {
    case "SUBMITTED":
    case "AUTO_REVIEW":
      set(1, "current", "Идёт проверка");
      return steps;
    case "MANUAL_REVIEW":
      set(1, "done");
      set(2, "current", "Нужно решение");
      return steps;
    case "WAITING_FOR_CLIENT":
      set(1, "done");
      set(2, "current", "Ждём клиента");
      return steps;
    default:
      break;
  }

  set(1, "done");
  set(
    2,
    item.decision?.automatic ? "skipped" : "done",
    item.decision?.automatic ? "Не потребовалось" : undefined,
  );

  if (item.status === "REJECTED") {
    set(3, "failed", "Отказ");
    [4, 5, 6].forEach((index) => set(index, "skipped", "—"));
    return steps;
  }

  set(
    3,
    "done",
    item.decision?.terms && item.decision.differences.length > 0 ? "Другие условия" : "Одобрено",
  );
  switch (item.disbursement?.status) {
    case "OFFER_ACCEPTED":
      set(4, "done", "Приняты");
      set(5, "current", "Ждём подпись");
      break;
    case "SIGNED":
      set(4, "done", "Приняты");
      set(5, "done", "Подписан");
      set(6, "current", "Готовится выдача");
      break;
    case "DISBURSED":
      set(4, "done", "Приняты");
      set(5, "done", "Подписан");
      set(6, "done", "Выдано (демо)");
      break;
    default:
      set(4, "current", "Ждём клиента");
  }

  return steps;
}

export function isReviewState(status: string) {
  return REVIEW_STATUSES.has(status);
}

const MONTHS_IN_YEAR = 12;
const PERCENT = 100;

export function calcPayment(amount: number, termMonths: number, annualRate: number) {
  if (amount <= 0 || termMonths <= 0) {
    return 0;
  }

  const rate = annualRate / PERCENT / MONTHS_IN_YEAR;

  return rate === 0 ? amount / termMonths : amount * (rate / (1 - (1 + rate) ** -termMonths));
}

export function coverageRatio(
  financials: IStaffCase["bankFinancials"],
  payment: number,
): number | undefined {
  const { receipts, expenses, debt } = financials;

  if (receipts === undefined || expenses === undefined || debt === undefined) {
    return undefined;
  }

  const load = debt + payment;

  return load > 0 ? (receipts - expenses) / load : undefined;
}

export function sameTerms(a: ITerms | undefined, amount?: number, term?: number) {
  return a !== undefined && a.amount === amount && a.termMonths === term;
}
