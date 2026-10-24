import axios, { isCancel } from "axios";

import { toApiError } from "./lib";

export const apiClient = axios.create({
  baseURL: __API_URL__.replace(/\/$/, ""),
  headers: { Accept: "application/json" },
});

apiClient.interceptors.response.use(undefined, (error: unknown) =>
  Promise.reject(isCancel(error) ? error : toApiError(error)),
);
