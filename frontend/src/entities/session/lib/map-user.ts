import { kopecksToRubles } from "@shared/lib";

import type { ICompanyDto, ICompanyFinancialsDto, IUserDto } from "../api";
import type { ICompanyFinancials, ISessionCompany, ISessionUser } from "../model/types";

function optionalRubles(value: string | null) {
  return value === null ? undefined : kopecksToRubles(value);
}

function mapFinancials(dto: ICompanyFinancialsDto): ICompanyFinancials {
  return {
    confirmedMonthlyReceipts: optionalRubles(dto.confirmed_monthly_receipts),
    monthlyOperatingExpenses: optionalRubles(dto.monthly_operating_expenses),
    knownMonthlyDebtPayment: optionalRubles(dto.known_monthly_debt_payment),
    period: dto.period,
    source: dto.source,
    coverage: dto.coverage,
  };
}

function mapCompany(dto: ICompanyDto): ISessionCompany {
  return {
    id: dto.id,
    inn: dto.inn,
    name: dto.name,
    legalForm: dto.legal_form,
    activity: dto.activity,
    region: dto.region,
    registrationDate: dto.registration_date,
    financials: dto.financials && mapFinancials(dto.financials),
  };
}

export function mapUser(dto: IUserDto): ISessionUser {
  const { id, role, full_name: fullName, position, phone, permissions, company } = dto;

  return {
    id,
    role,
    fullName,
    position,
    phone,
    canPrepare: permissions.can_prepare,
    canSubmit: permissions.can_submit,
    canSign: permissions.can_accept && permissions.can_sign,
    canDecide: permissions.can_decide,
    canManagePolicy: permissions.can_manage_policy,
    companyName: company?.name,
    company: company && mapCompany(company),
  };
}
