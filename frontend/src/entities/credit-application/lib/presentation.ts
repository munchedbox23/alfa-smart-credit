import type { ChipTone } from "@shared/ui";

import type { IApplicationListItem } from "../model/types";

export interface IListPresentation {
  label: string;
  tone: ChipTone;
  actionLabel: string;
}

interface IViewer {
  canSign: boolean;
}

function presentApproved(item: IApplicationListItem, viewer: IViewer): IListPresentation {
  switch (item.disbursementStatus) {
    case "DISBURSED":
      return { label: "Выдача смоделирована", tone: "success", actionLabel: "Посмотреть итог" };
    case "OFFER_ACCEPTED":
    case "SIGNED":
      return { label: "Подписание", tone: "warning", actionLabel: "Ход выдачи" };
    default:
      break;
  }

  if (viewer.canSign) {
    return { label: "Нужна подпись", tone: "warning", actionLabel: "Проверить и подписать" };
  }
  if (item.handedOff) {
    return { label: "Передано подписанту", tone: "success", actionLabel: "Посмотреть статус" };
  }

  return { label: "Предложение готово", tone: "success", actionLabel: "Посмотреть условия" };
}

export function presentApplication(item: IApplicationListItem, viewer: IViewer): IListPresentation {
  switch (item.status) {
    case "DRAFT":
      return { label: "Не отправлен", tone: "neutral", actionLabel: "Продолжить" };
    case "SUBMITTED":
    case "AUTO_REVIEW":
      return { label: "Проверяется", tone: "warning", actionLabel: "Ход рассмотрения" };
    case "MANUAL_REVIEW":
      return { label: "У менеджера", tone: "warning", actionLabel: "Ход рассмотрения" };
    case "WAITING_FOR_CLIENT":
      return { label: "Нужны сведения", tone: "warning", actionLabel: "Ответить на запрос" };
    case "APPROVED":
      return presentApproved(item, viewer);
    case "REJECTED":
      return { label: "Отказ", tone: "neutral", actionLabel: "Посмотреть решение" };
  }
}

export function needsAttention(item: IApplicationListItem, viewer: IViewer) {
  if (item.status === "WAITING_FOR_CLIENT") {
    return true;
  }

  return (
    item.status === "APPROVED" &&
    viewer.canSign &&
    (item.disbursementStatus === "OFFER_PENDING" || item.disbursementStatus === "OFFER_ACCEPTED")
  );
}
