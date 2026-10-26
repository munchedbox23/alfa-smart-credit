import { apiClient } from "@shared/api";

import type {
  IAuditEntryDto,
  IInviteParams,
  IInvitePreviewDto,
  IInviteResultDto,
  IRightsDto,
  ITeamDto,
} from "./types";

export async function getTeam(signal?: AbortSignal) {
  const { data } = await apiClient.get<ITeamDto>("/v1/company/team", { signal });

  return data;
}

export async function getCompanyAudit(signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IAuditEntryDto[] }>("/v1/company/audit", {
    signal,
  });

  return data.items;
}

export async function inviteEmployee({ fullName, position, phone, rights }: IInviteParams) {
  const { data } = await apiClient.post<IInviteResultDto>("/v1/company/invitations", {
    full_name: fullName,
    position,
    phone,
    permissions: rights,
  });

  return data;
}

export async function resendInvitation(id: string) {
  const { data } = await apiClient.post<IInviteResultDto>(`/v1/company/invitations/${id}/resend`);

  return data;
}

export async function cancelInvitation(id: string) {
  await apiClient.delete(`/v1/company/invitations/${id}`);
}

export async function updateEmployeeRights(id: string, rights: IRightsDto) {
  await apiClient.patch(`/v1/company/employees/${id}`, { permissions: rights });
}

export async function revokeEmployee(id: string) {
  await apiClient.delete(`/v1/company/employees/${id}/access`);
}

export async function inspectInvitation(token: string) {
  const { data } = await apiClient.post<IInvitePreviewDto>("/v1/auth/invitations/inspect", {
    token,
  });

  return data;
}

export async function acceptInvitation(
  token: string,
  password: string,
  consent: { documentType: string; documentVersion: string },
) {
  const { data } = await apiClient.post("/v1/auth/invitations/accept", {
    token,
    password,
    consent: { document_type: consent.documentType, document_version: consent.documentVersion },
  });

  return data;
}
