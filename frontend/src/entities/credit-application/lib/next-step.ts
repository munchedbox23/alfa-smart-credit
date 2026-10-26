import type { ICreditApplication } from "../model/types";

export type NextStepTone = "wait" | "action" | "done" | "stop";

export interface INextStep {
  tone: NextStepTone;
  what: string;
  why: string;
  action: string;
  owner: string;
}

const NOTHING_REQUIRED = "Сейчас от вас ничего не требуется";
const BANK_AUTO = "Банк, автоматически";
const BANK_SPECIALIST = "Специалист банка";

function signerName(application: ICreditApplication) {
  const person = application.disbursement?.handOff?.signer;

  return person ? `${person.fullName}, ${person.position}` : "Уполномоченный подписант компании";
}

function approved(application: ICreditApplication): INextStep {
  const { availableActions: actions, disbursement, decision } = application;
  const changed = (decision?.differences.length ?? 0) > 0;
  const why = changed
    ? "Условия отличаются от запрошенных: причину и сравнение смотрите ниже."
    : (decision?.clientExplanation ?? "Заявка одобрена на запрошенных условиях.");

  switch (disbursement?.status) {
    case "DISBURSED":
      return {
        tone: "done",
        what: "Выдача смоделирована",
        why: "Договор подписан, деньги «зачислены» на расчётный счёт (демо).",
        action: NOTHING_REQUIRED,
        owner: "Завершено",
      };
    case "SIGNED":
      return {
        tone: "wait",
        what: "Договор подписан, банк моделирует выдачу",
        why: "Деньги «зачисляются» на расчётный счёт, страница обновится сама.",
        action: NOTHING_REQUIRED,
        owner: BANK_AUTO,
      };
    case "OFFER_ACCEPTED":
      return actions.includes("sign")
        ? {
            tone: "action",
            what: "Условия приняты, осталось подписать договор",
            why: "Подпись завершает сделку.",
            action: "Проверьте договор и подпишите его",
            owner: "Вы",
          }
        : {
            tone: "wait",
            what: "Условия приняты, ждём подписи",
            why: "Договор может подписать только уполномоченный сотрудник.",
            action: NOTHING_REQUIRED,
            owner: signerName(application),
          };
    default:
  }

  if (actions.includes("accept_offer") || actions.includes("sign")) {
    return {
      tone: "action",
      what: "Предложение банка готово",
      why,
      action: "Проверьте условия, примите их и подпишите договор",
      owner: "Вы",
    };
  }
  if (actions.includes("hand_off")) {
    return {
      tone: "action",
      what: "Предложение банка готово",
      why: `${why} Принять условия и подписать договор может только подписант.`,
      action: "Передайте заявку подписанту",
      owner: "Вы",
    };
  }
  if (disbursement?.handOff) {
    return {
      tone: "wait",
      what: "Предложение передано подписанту",
      why,
      action: NOTHING_REQUIRED,
      owner: signerName(application),
    };
  }

  return {
    tone: "wait",
    what: "Предложение банка готово",
    why,
    action: "Принять условия и подписать договор может подписант компании",
    owner: "Уполномоченный подписант компании",
  };
}

export function describeNextStep(application: ICreditApplication): INextStep {
  const { status, availableActions: actions } = application;

  if (application.processing.status === "FAILED") {
    return {
      tone: "wait",
      what: "Не удалось завершить проверку",
      why: "Это техническая ошибка, а не отказ. Повторно подавать заявку не нужно.",
      action: "Обновите страницу позже",
      owner: "Банк",
    };
  }

  switch (status) {
    case "DRAFT":
      return {
        tone: "action",
        what: "Заявка не отправлена",
        why: "Черновик сохранён, банк его пока не видит.",
        action: actions.includes("submit")
          ? "Проверьте данные и отправьте заявку"
          : "Отправить заявку может сотрудник с правом подачи",
        owner: actions.includes("submit") ? "Вы" : "Сотрудник компании с правом подачи",
      };
    case "SUBMITTED":
    case "AUTO_REVIEW":
      return {
        tone: "wait",
        what: "Банк проверяет заявку",
        why: "Сверяем данные компании и запрошенные условия с правилами банка.",
        action: NOTHING_REQUIRED,
        owner: BANK_AUTO,
      };
    case "MANUAL_REVIEW":
      return {
        tone: "wait",
        what: "Заявку рассматривает специалист банка",
        why: "Условия или сумма требуют решения специалиста, а не автоматической проверки.",
        action: NOTHING_REQUIRED,
        owner: BANK_SPECIALIST,
      };
    case "WAITING_FOR_CLIENT":
      return actions.includes("respond")
        ? {
            tone: "action",
            what: "Банку нужны сведения",
            why:
              application.infoRequest?.message ??
              "Без этих сведений банк не может принять решение.",
            action: "Ответьте на запрос банка",
            owner: "Вы",
          }
        : {
            tone: "wait",
            what: "Банку нужны сведения",
            why:
              application.infoRequest?.message ??
              "Без этих сведений банк не может принять решение.",
            action: "Ответить на запрос может сотрудник с правом подачи заявок",
            owner: "Сотрудник компании с правом подачи",
          };
    case "APPROVED":
      return approved(application);
    case "REJECTED":
      return {
        tone: "stop",
        what: "Сейчас банк не может предложить этот кредит",
        why:
          application.decision?.clientExplanation ??
          "Решение относится к этой заявке и указанным условиям.",
        action: "Проверьте сведения о компании или подайте другую заявку",
        owner: "Вы",
      };
  }
}
