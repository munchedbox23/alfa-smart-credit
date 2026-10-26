import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getNotificationSettings,
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationSettings,
} from "../api";
import { mapNotificationPage, mapSettings } from "../lib";
import { NOTIFICATIONS_PAGE_SIZE, UNREAD_REFRESH_MS } from "./constants";
import type { INotificationSettings } from "./types";

export const notificationsQueryKey = ["notifications"] as const;
const unreadQueryKey = [...notificationsQueryKey, "unread"] as const;
const settingsQueryKey = [...notificationsQueryKey, "settings"] as const;

export function useUnreadCount() {
  return useQuery({
    queryKey: unreadQueryKey,
    queryFn: ({ signal }) => getUnreadCount(signal),
    refetchInterval: UNREAD_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export function useNotificationPage(page: number, enabled: boolean) {
  return useQuery({
    queryKey: [...notificationsQueryKey, "page", page],
    queryFn: async ({ signal }) =>
      mapNotificationPage(await getNotifications(page, NOTIFICATIONS_PAGE_SIZE, signal)),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useReadNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
  });
}

export function useReadAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
  });
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: settingsQueryKey,
    queryFn: async ({ signal }) => mapSettings(await getNotificationSettings(signal)),
  });
}

export function useUpdateNotificationSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      settings: Pick<INotificationSettings, "importantOnly" | "emailEnabled" | "email">,
    ) =>
      updateNotificationSettings({
        important_only: settings.importantOnly,
        email_enabled: settings.emailEnabled,
        email: settings.email,
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
  });
}
