import type { UserRole } from "@shared/types";

export interface ICompanyFinancials {
  confirmedMonthlyReceipts?: number;
  monthlyOperatingExpenses?: number;
  knownMonthlyDebtPayment?: number;
  period: string;
  source: string;
  coverage: string;
}

export interface ISessionCompany {
  id: string;
  inn: string;
  name: string;
  legalForm: string;
  activity: string;
  region: string;
  registrationDate: string;
  financials?: ICompanyFinancials;
}

export interface ISessionUser {
  id: string;
  role: UserRole;
  fullName: string;
  position: string;
  phone: string;
  canPrepare: boolean;
  canSubmit: boolean;
  canSign: boolean;
  canDecide: boolean;
  canManagePolicy: boolean;
  companyName?: string;
  company?: ISessionCompany;
}

export type SessionStatus = "loading" | "authenticated" | "anonymous";
