import { apiClient } from "@shared/api";

import type {
  IAnalyticsDto,
  IEventDto,
  IPolicyDto,
  IProductVersionDto,
  IQueuePageDto,
  IQueueParams,
  IStaffCaseDto,
  IStaffProductDto,
} from "./types";

function operationKey(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export async function getQueuePage(params: IQueueParams, signal?: AbortSignal) {
  const { data } = await apiClient.get<IQueuePageDto>("/v1/manager/applications/page", {
    params: {
      group: params.group,
      q: params.q || undefined,
      sort: params.sort === "default" ? undefined : params.sort,
      page: params.page,
      size: params.size,
      assignee: params.assignee || undefined,
    },
    signal,
  });

  return data;
}

export async function getStaffCase(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<IStaffCaseDto>(`/v1/applications/${id}`, { signal });

  return data;
}

export async function getEvents(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IEventDto[] }>(`/v1/applications/${id}/events`, {
    signal,
  });

  return data.items;
}

export async function claimApplication(id: string, expectedVersion: number) {
  const { data } = await apiClient.post<IStaffCaseDto>(`/v1/manager/applications/${id}/claim`, {
    expected_version: expectedVersion,
    operation_key: operationKey("claim"),
  });

  return data;
}

export interface IRequestInfoParams {
  id: string;
  expectedVersion: number;
  fields: string[];
  reasonCode: string;
  message: string;
}

export async function requestInformation(params: IRequestInfoParams) {
  const { data } = await apiClient.post<IStaffCaseDto>(
    `/v1/manager/applications/${params.id}/information-requests`,
    {
      expected_version: params.expectedVersion,
      operation_key: operationKey("info"),
      requested_fields: params.fields,
      reason_code: params.reasonCode,
      message: params.message,
    },
  );

  return data;
}

export interface IDecideParams {
  id: string;
  expectedVersion: number;
  outcome: "APPROVED" | "REJECTED";
  reasonCode: string;
  clientExplanation: string;
  internalComment: string;
  terms?: { amountKopecks: string; termMonths: number };
  productId?: string;
}

export async function decideApplication(params: IDecideParams) {
  const { data } = await apiClient.post<IStaffCaseDto>(
    `/v1/manager/applications/${params.id}/decision`,
    {
      expected_version: params.expectedVersion,
      operation_key: operationKey("decide"),
      outcome: params.outcome,
      reason_code: params.reasonCode,
      client_explanation: params.clientExplanation,
      internal_comment: params.internalComment,
      product_id: params.productId,
      approved_terms: params.terms && {
        amount: params.terms.amountKopecks,
        term_months: params.terms.termMonths,
      },
    },
  );

  return data;
}

export async function retryStage(id: string) {
  const { data } = await apiClient.post<IStaffCaseDto>(`/v1/manager/applications/${id}/retry`, {
    operation_key: operationKey("retry"),
  });

  return data;
}

export async function getAnalytics(from: string, to: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<IAnalyticsDto>("/v1/manager/analytics", {
    params: { date_from: from, date_to: to },
    signal,
  });

  return data;
}

export async function getPolicies(signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IPolicyDto[] }>("/v1/manager/policies", { signal });

  return data.items;
}

export interface IPolicyParams {
  autoMaxAmountKopecks: string;
  minCoverageRatio: number;
  maxTrancheTermMonths: number;
  maxReceiptDays: number;
  note: string;
}

export async function createPolicy(params: IPolicyParams) {
  const { data } = await apiClient.post<IPolicyDto>("/v1/manager/policies", {
    auto_max_amount: params.autoMaxAmountKopecks,
    min_coverage_ratio: params.minCoverageRatio,
    max_tranche_term_months: params.maxTrancheTermMonths,
    max_receipt_days: params.maxReceiptDays,
    note: params.note,
  });

  return data;
}

export async function getStaffProducts(signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IStaffProductDto[] }>("/v1/manager/products", {
    signal,
  });

  return data.items;
}

export async function getProductVersions(id: string, signal?: AbortSignal) {
  const { data } = await apiClient.get<{ items: IProductVersionDto[] }>(
    `/v1/manager/products/${id}/versions`,
    { signal },
  );

  return data.items;
}

export interface IProductParams {
  id: string;
  description: string;
  minAmountKopecks: string;
  maxAmountKopecks: string;
  terms: number[];
  annualRate: number;
  route: "AUTO_ELIGIBLE" | "MANAGER_ONLY";
  active: boolean;
  note: string;
}

export async function updateProduct(params: IProductParams) {
  const { data } = await apiClient.put<IProductVersionDto>(`/v1/manager/products/${params.id}`, {
    description: params.description,
    min_amount: params.minAmountKopecks,
    max_amount: params.maxAmountKopecks,
    allowed_terms_months: params.terms,
    annual_rate: params.annualRate,
    route: params.route,
    active: params.active,
    note: params.note,
  });

  return data;
}
