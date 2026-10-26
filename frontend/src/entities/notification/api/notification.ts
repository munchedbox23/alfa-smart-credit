import { apiClient } from "@shared/api";

import type { INotificationPageDto, INotificationSettingsDto } from "./types";

export async function getNotifications(page: number, size: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<INotificationPageDto>("/v1/notifications", {
    params: { page, size },
    signal,
  });

  return data;
}

export async function getUnreadCount(signal?: AbortSignal) {
  const { data } = await apiClient.get<{ unread: number }>("/v1/notifications/unread-count", {
    signal,
  });

  return data.unread;
}

export async function markNotificationRead(id: string) {
  await apiClient.post(`/v1/notifications/${id}/read`);
}

export async function markAllNotificationsRead() {
  await apiClient.post("/v1/notifications/read-all");
}

export async function getNotificationSettings(signal?: AbortSignal) {
  const { data } = await apiClient.get<INotificationSettingsDto>("/v1/notifications/settings", {
    signal,
  });

  return data;
}

export async function updateNotificationSettings(
  settings: Omit<INotificationSettingsDto, "email_available">,
) {
  const { data } = await apiClient.put<INotificationSettingsDto>(
    "/v1/notifications/settings",
    settings,
  );

  return data;
}
