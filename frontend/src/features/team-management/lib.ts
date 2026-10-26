import { ApiError } from "@shared/api";

import { TEAM_COPY } from "./constants";

export function describeRights(rights: {
  canPrepare: boolean;
  canSubmit: boolean;
  canAccept: boolean;
  canSign: boolean;
}) {
  const { rights: copy } = TEAM_COPY;
  const items: string[] = [];

  if (rights.canPrepare) {
    items.push(copy.prepare);
  }
  if (rights.canSubmit) {
    items.push(copy.submit);
  }
  if (rights.canAccept && rights.canSign) {
    items.push(copy.accept, copy.sign);
  } else if (rights.canAccept) {
    items.push(copy.accept);
  }

  return items;
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : TEAM_COPY.errors.generic;
}

export function fieldMessage(error: unknown, field: string) {
  return error instanceof ApiError
    ? error.fieldErrors.find((item) => item.field === field)?.message
    : undefined;
}
