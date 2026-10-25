import axios, { isCancel } from "axios";

import { notifyUnauthorized, toApiError } from "./lib";

export const apiClient = axios.create({
  baseURL: __API_URL__.replace(/\/$/, ""),
  headers: { Accept: "application/json" },
  withCredentials: true,
});

const LOGIN_PATH = "/v1/auth/login";

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (isCancel(error)) {
    return Promise.reject(error);
  }

  const apiError = toApiError(error);
  const isLoginRequest = axios.isAxiosError(error) && error.config?.url === LOGIN_PATH;

  if (
    !isLoginRequest &&
    apiError instanceof Error &&
    "status" in apiError &&
    apiError.status === 401
  ) {
    notifyUnauthorized();
  }

  return Promise.reject(apiError);
});
