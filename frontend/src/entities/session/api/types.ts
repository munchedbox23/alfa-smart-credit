import type { UserRole } from "@shared/types";

export interface ICompanyFinancialsDto {
  confirmed_monthly_receipts: string | null;
  monthly_operating_expenses: string | null;
  known_monthly_debt_payment: string | null;
  period: string;
  source: string;
  coverage: string;
  currency: string;
}

export interface ICompanyDto {
  id: string;
  inn: string;
  name: string;
  legal_form: string;
  activity: string;
  region: string;
  registration_date: string;
  financials?: ICompanyFinancialsDto;
}

export interface IUserDto {
  id: string;
  role: UserRole;
  full_name: string;
  position: string;
  phone: string;
  permissions: {
    can_prepare: boolean;
    can_submit: boolean;
    can_accept: boolean;
    can_sign: boolean;
    can_decide: boolean;
    can_manage_policy: boolean;
  };
  company?: ICompanyDto;
}

export interface ILoginResultDto {
  expires_at: string;
  user: IUserDto;
}
