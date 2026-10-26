import type { IDocumentDto, IFileDto } from "../api/document";
import type { IApplicationDocument, IGeneratedFile } from "../model/types";

export function mapDocument(dto: IDocumentDto): IApplicationDocument {
  return {
    id: dto.id,
    title: dto.title,
    fileName: dto.file_name,
    contentType: dto.content_type,
    size: dto.size_bytes,
    uploadedBy: dto.uploaded_by,
    fromBank: dto.side === "STAFF",
    mine: dto.mine,
    createdAt: dto.created_at,
  };
}

export function mapFile(dto: IFileDto): IGeneratedFile {
  return {
    kind: dto.kind,
    title: dto.title,
    fileName: dto.file_name,
    contentType: dto.content_type,
    available: dto.available,
    reason: dto.reason,
  };
}

const KILOBYTE = 1024;
const MEGABYTE = KILOBYTE * KILOBYTE;

export function formatFileSize(bytes: number) {
  if (bytes >= MEGABYTE) {
    return `${(bytes / MEGABYTE).toFixed(1).replace(".", ",")} МБ`;
  }

  return `${Math.max(1, Math.round(bytes / KILOBYTE))} КБ`;
}

export const MAX_FILE_BYTES = 5 * MEGABYTE;
export const ACCEPTED_TYPES = ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg";

export function documentUrl(applicationId: string, documentId: string) {
  return `${__API_URL__.replace(/\/$/, "")}/v1/applications/${applicationId}/documents/${documentId}/content`;
}

export function fileUrl(applicationId: string, kind: string) {
  return `${__API_URL__.replace(/\/$/, "")}/v1/applications/${applicationId}/files/${kind}`;
}
