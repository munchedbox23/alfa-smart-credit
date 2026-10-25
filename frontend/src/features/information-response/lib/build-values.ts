import { rublesToKopecks } from "@shared/lib";

import { REQUESTABLE_FIELDS } from "../constants";

export type ResponseValues = Record<string, string | boolean | undefined>;

const LIST_SEPARATOR = /[,;]\s*/;
const MONTH_FIELDS = new Set(["peak_months"]);

export function isFilled(value: string | boolean | undefined) {
  return value !== undefined && value !== "";
}

export function buildResponseBody(fields: readonly string[], values: ResponseValues) {
  const body: Record<string, unknown> = {};

  for (const field of fields) {
    const value = values[field];
    const meta = REQUESTABLE_FIELDS[field];

    if (!meta || !isFilled(value)) {
      continue;
    }

    if (meta.kind === "money") {
      body[field] = rublesToKopecks(Number(value));
    } else if (meta.kind === "list") {
      const items = String(value)
        .split(LIST_SEPARATOR)
        .map((item) => item.trim())
        .filter(Boolean);

      body[field] = MONTH_FIELDS.has(field) ? items.map(Number) : items;
    } else {
      body[field] = value;
    }
  }

  return body;
}
