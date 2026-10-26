import { apiClient } from "@shared/api";

export interface IDocumentDto {
  id: string;
  title: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: string;
  side: "CLIENT" | "STAFF";
  mine: boolean;
  created_at: string;
}

export interface IFileDto {
  kind: string;
  title: string;
  file_name: string;
  content_type: string;
  available: boolean;
  reason?: string;
}

export async function getDocuments(applicationId: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IDocumentDto[] }>(
    `/v1/applications/${applicationId}/documents`,
    { signal },
  );

  return data.items;
}

export async function uploadDocument(applicationId: string, file: File, title: string) {
  const form = new FormData();

  form.set("title", title);
  form.set("file", file);

  const { data } = await apiClient.post<IDocumentDto>(
    `/v1/applications/${applicationId}/documents`,
    form,
  );

  return data;
}

export async function deleteDocument(applicationId: string, documentId: string) {
  await apiClient.delete(`/v1/applications/${applicationId}/documents/${documentId}`);
}

export async function getFiles(applicationId: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IFileDto[] }>(
    `/v1/applications/${applicationId}/files`,
    { signal },
  );

  return data.items;
}
