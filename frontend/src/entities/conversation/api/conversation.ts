import { apiClient } from "@shared/api";

export interface IAttachmentDto {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
}

export interface IMessageDto {
  id: string;
  author: string;
  side: "CLIENT" | "STAFF";
  mine: boolean;
  text: string;
  created_at: string;
  attachments?: IAttachmentDto[];
}

export interface IConversationDto {
  items: IMessageDto[];
  unread: number;
  can_write: boolean;
  read_only_reason?: string;
}

export async function getConversation(applicationId: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<IConversationDto>(
    `/v1/applications/${applicationId}/messages`,
    { signal },
  );

  return data;
}

export async function sendMessage(applicationId: string, text: string, files: readonly File[]) {
  if (files.length === 0) {
    const { data } = await apiClient.post<IMessageDto>(
      `/v1/applications/${applicationId}/messages`,
      { text },
    );

    return data;
  }

  const form = new FormData();

  form.set("text", text);
  files.forEach((file) => form.append("files", file));

  const { data } = await apiClient.post<IMessageDto>(
    `/v1/applications/${applicationId}/messages`,
    form,
  );

  return data;
}

export async function markConversationRead(applicationId: string) {
  await apiClient.post(`/v1/applications/${applicationId}/messages/read`);
}
