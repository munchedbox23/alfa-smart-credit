import { formatMonths, formatRubles } from "@shared/lib";

import { FORM_FACTS, PURPOSE_TITLES } from "../constants";
import type { IStaffCase, IStaffRow } from "../model/types";

export type StatusTone = "neutral" | "violet" | "amber" | "blue" | "green" | "red";

export function rowTone(row: Pick<IStaffRow, "status" | "group" | "stage">): StatusTone {
  if (row.status === "REJECTED") {
    return "red";
  }
  if (row.status === "MANUAL_REVIEW") {
    return "violet";
  }
  switch (row.group) {
    case "client":
      return "amber";
    case "system":
      return "blue";
    case "done":
      return "green";
    default:
      return "neutral";
  }
}

export function rowLabel(row: Pick<IStaffRow, "stage" | "statusLabel">) {
  return row.stage || row.statusLabel;
}

export interface IFormFact {
  key: string;
  title: string;
  value: string;
}

function formatFact(kind: (typeof FORM_FACTS)[number]["kind"], raw: unknown) {
  switch (kind) {
    case "money":
      return formatRubles(Number(raw) / 100);
    case "months":
      return formatMonths(Number(raw));
    case "flag":
      return raw === true ? "Да" : "Нет";
    case "purpose":
      return PURPOSE_TITLES[String(raw)] ?? String(raw);
    case "list":
      return Array.isArray(raw) ? raw.join(", ") : String(raw);
    default:
      return String(raw);
  }
}

export function describeForm(form: IStaffCase["form"]): IFormFact[] {
  return FORM_FACTS.flatMap(({ key, title, kind }) => {
    const raw = form[key];

    if (raw === undefined || raw === "") {
      return [];
    }
    if (key === "not_urgent") {
      return [{ key, title, value: raw === true ? "Не срочно" : "Срочно" }];
    }

    return [{ key, title, value: formatFact(kind, raw) }];
  });
}
