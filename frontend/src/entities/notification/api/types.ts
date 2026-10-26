export interface INotificationDto {
  id: string;
  kind: string;
  title: string;
  body: string;
  link?: string;
  application_id?: string;
  important: boolean;
  read: boolean;
  created_at: string;
}

export interface INotificationPageDto {
  items: INotificationDto[];
  total: number;
  unread: number;
  page: number;
  size: number;
}

export interface INotificationSettingsDto {
  important_only: boolean;
  email_enabled: boolean;
  email: string;
  email_available: boolean;
}
