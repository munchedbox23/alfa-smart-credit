import { apiClient } from "@shared/api";

import { toApplicationFormDto } from "../lib/mappers";
import type { IApplicationForm } from "../model/types";
import type { IApplicationsResponseDto, ICreditApplicationDto } from "./types";

function operationKey(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

async function post(path: string, body?: object) {
  const { data } = await apiClient.post<ICreditApplicationDto>(path, body);

  return data;
}

export async function getApplications(signal?: AbortSignal) {
  const { data } = await apiClient.get<IApplicationsResponseDto>("/v1/applications", { signal });

  return data;
}

export async function getApplication(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<ICreditApplicationDto>(`/v1/applications/${id}`, { signal });

  return data;
}

export function createApplication(productId: string, form: Partial<IApplicationForm>) {
  return post("/v1/applications", {
    product_id: productId,
    values: toApplicationFormDto(form),
    operation_key: operationKey("create"),
  });
}

export async function saveApplicationDraft(
  id: string,
  expectedVersion: number,
  form: Partial<IApplicationForm>,
) {
  const { data } = await apiClient.patch<ICreditApplicationDto>(`/v1/applications/${id}`, {
    expected_version: expectedVersion,
    values: toApplicationFormDto(form),
  });

  return data;
}

export function submitApplication(id: string, expectedVersion: number) {
  return post(`/v1/applications/${id}/submit`, {
    expected_version: expectedVersion,
    operation_key: operationKey("submit"),
  });
}

export function respondToInformationRequest(
  id: string,
  requestId: string,
  expectedVersion: number,
  values: Record<string, unknown>,
) {
  return post(`/v1/applications/${id}/information-responses`, {
    request_id: requestId,
    expected_version: expectedVersion,
    operation_key: operationKey("respond"),
    values,
  });
}

export function handOffOffer(id: string) {
  return post(`/v1/applications/${id}/offer/handoff`, { operation_key: operationKey("handoff") });
}

export function acceptApplicationOffer(id: string) {
  return post(`/v1/applications/${id}/offer/accept`, { operation_key: operationKey("accept") });
}

export function signApplicationOffer(id: string) {
  return post(`/v1/applications/${id}/offer/sign`, { operation_key: operationKey("sign") });
}
