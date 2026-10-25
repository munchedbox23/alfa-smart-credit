import { apiClient } from "@shared/api";

import type { IUserDto } from "./types";

export async function getCurrentUser(signal?: AbortSignal) {
  const { data } = await apiClient.get<IUserDto>("/v1/me", { signal });

  return data;
}

export async function logout() {
  await apiClient.post("/v1/auth/logout");
}
