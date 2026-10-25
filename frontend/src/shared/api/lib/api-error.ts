import { isAxiosError } from "axios";

import type { IApiErrorBody, IApiFieldError } from "../model";

const DEFAULT_ERROR_MESSAGE = "Не удалось выполнить запрос";

export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;
  readonly fieldErrors: readonly IApiFieldError[];

  constructor(body: IApiErrorBody, status?: number) {
    super(body.message ?? DEFAULT_ERROR_MESSAGE);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.requestId = body.request_id;
    this.fieldErrors = body.field_errors ?? [];
  }
}

export function toApiError(error: unknown) {
  if (!isAxiosError<IApiErrorBody>(error)) {
    return error;
  }

  return new ApiError(error.response?.data ?? {}, error.response?.status);
}
