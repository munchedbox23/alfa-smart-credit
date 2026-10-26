import type { RecommendedAction } from "@entities/staff-application";
import { ApiError } from "@shared/api";

export function apiMessages(error: unknown) {
  if (!(error instanceof ApiError)) {
    return error
      ? {
          general: "Не удалось сохранить. Попробуйте ещё раз",
          fields: {} as Record<string, string>,
        }
      : undefined;
  }

  const fields: Record<string, string> = Object.fromEntries(
    error.fieldErrors.map((item) => [item.field, item.message]),
  );

  return { general: error.fieldErrors.length > 0 ? undefined : error.message, fields };
}

interface IOverrideProps {
  recommended?: RecommendedAction;
  chosen: RecommendedAction;
}

export function isOverride({ recommended, chosen }: IOverrideProps) {
  return recommended !== undefined && recommended !== chosen;
}

export const MIN_JUSTIFICATION = 10;

export function justificationError(required: boolean, value: string, serverMessage?: string) {
  if (serverMessage) {
    return serverMessage;
  }

  return required && value.trim().length < MIN_JUSTIFICATION
    ? "Опишите обоснование: не короче 10 символов"
    : undefined;
}
