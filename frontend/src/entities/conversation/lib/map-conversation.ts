import type { IConversationDto } from "../api";
import type { IConversation } from "../model/types";

export function mapConversation(dto: IConversationDto): IConversation {
  return {
    messages: dto.items.map((item) => ({
      id: item.id,
      author: item.author,
      fromBank: item.side === "STAFF",
      mine: item.mine,
      text: item.text,
      createdAt: item.created_at,
      attachments: (item.attachments ?? []).map((file) => ({
        id: file.id,
        fileName: file.file_name,
        contentType: file.content_type,
        size: file.size_bytes,
      })),
    })),
    unread: dto.unread,
    canWrite: dto.can_write,
    readOnlyReason: dto.read_only_reason,
  };
}
