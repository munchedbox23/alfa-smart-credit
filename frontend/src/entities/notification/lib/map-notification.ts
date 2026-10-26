import type { INotificationDto, INotificationPageDto, INotificationSettingsDto } from "../api";
import type { INotification, INotificationPage, INotificationSettings } from "../model/types";

function mapNotification(dto: INotificationDto): INotification {
  return {
    id: dto.id,
    kind: dto.kind,
    title: dto.title,
    body: dto.body,
    link: dto.link,
    applicationId: dto.application_id,
    important: dto.important,
    read: dto.read,
    createdAt: dto.created_at,
  };
}

export function mapNotificationPage(dto: INotificationPageDto): INotificationPage {
  return {
    items: dto.items.map(mapNotification),
    total: dto.total,
    unread: dto.unread,
    page: dto.page,
    size: dto.size,
  };
}

export function isInternalLink(link?: string): link is string {
  return typeof link === "string" && link.startsWith("/") && !link.startsWith("//");
}

export function mapSettings(dto: INotificationSettingsDto): INotificationSettings {
  return {
    importantOnly: dto.important_only,
    emailEnabled: dto.email_enabled,
    email: dto.email,
    emailAvailable: dto.email_available,
  };
}
