import { apiClient } from "@shared/api";

import type { IUserDto } from "./types";

export async function getCurrentUser(signal?: AbortSignal) {
  const { data } = await apiClient.get<IUserDto>("/v1/me", { signal });

  return data;
}

export async function logout() {
  await apiClient.post("/v1/auth/logout");
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await apiClient.post("/v1/auth/password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
}

export async function logoutEverywhere() {
  await apiClient.post("/v1/auth/logout-all");
}
