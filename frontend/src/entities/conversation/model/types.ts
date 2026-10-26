export interface IAttachment {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
}

export interface IMessage {
  id: string;
  author: string;
  fromBank: boolean;
  mine: boolean;
  text: string;
  createdAt: string;
  attachments: IAttachment[];
}

export interface IConversation {
  messages: IMessage[];
  unread: number;
  canWrite: boolean;
  readOnlyReason?: string;
}
