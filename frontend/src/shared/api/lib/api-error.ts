import { isAxiosError } from "axios";

import type { IApiErrorBody } from "../model";

const DEFAULT_ERROR_MESSAGE = "Не удалось выполнить запрос";

export class ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;

  constructor(body: IApiErrorBody, status?: number) {
    super(body.message ?? DEFAULT_ERROR_MESSAGE);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.requestId = body.request_id;
  }
}

export function toApiError(error: unknown) {
  if (!isAxiosError<IApiErrorBody>(error)) {
    return error;
  }

  return new ApiError(error.response?.data ?? {}, error.response?.status);
}
