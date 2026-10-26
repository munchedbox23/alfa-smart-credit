export interface INotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  link?: string;
  applicationId?: string;
  important: boolean;
  read: boolean;
  createdAt: string;
}

export interface INotificationPage {
  items: INotification[];
  total: number;
  unread: number;
  page: number;
  size: number;
}

export interface INotificationSettings {
  importantOnly: boolean;
  emailEnabled: boolean;
  email: string;
  emailAvailable: boolean;
}
