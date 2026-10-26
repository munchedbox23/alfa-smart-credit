import type { IPrivacyDocumentDto } from "../api";
import type { IPrivacyDocument } from "../model/types";

export function mapPrivacyDocument(dto: IPrivacyDocumentDto): IPrivacyDocument {
  const { effective_from: effectiveFrom, ...rest } = dto;

  return { ...rest, effectiveFrom };
}
