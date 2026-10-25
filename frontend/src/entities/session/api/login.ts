import { apiClient } from "@shared/api";

import type { ILoginResultDto } from "./types";

export interface ILoginConsent {
  documentType: string;
  documentVersion: string;
}

export interface ILoginParams {
  phone: string;
  password: string;
  remember: boolean;
  consent?: ILoginConsent;
}

export async function login({ phone, password, remember, consent }: ILoginParams) {
  const { data } = await apiClient.post<ILoginResultDto>("/v1/auth/login", {
    phone,
    password,
    remember,
    consent: consent && {
      document_type: consent.documentType,
      document_version: consent.documentVersion,
    },
  });

  return data;
}
