import type {
  ApplicationAction,
  ApplicationStatus,
  DisbursementStatus,
  ProcessingStage,
  ProcessingStatus,
} from "../model/types";

export interface IApplicationFormDto {
  need_purpose?: string;
  need_text?: string;
  requested_amount?: string;
  requested_term_months?: number;
  funds_needed_by?: string;
  not_urgent?: boolean;
  desired_monthly_payment?: string;
  collateral_available?: boolean;
  collateral_type?: string;
  estimated_collateral_value?: string;
  tranche_term_months?: number;
  expected_receipt_amount?: string;
  expected_receipt_date?: string;
  confirmed_monthly_receipts?: string;
  monthly_operating_expenses?: string;
  known_monthly_debt_payment?: string;
}

interface IProductRefDto {
  id: string;
  name: string;
  family: string;
}

export interface IApplicationListItemDto {
  id: string;
  number: number;
  title: string;
  product: IProductRefDto;
  requested_amount?: string;
  requested_term_months?: number;
  status: ApplicationStatus;
  application_version: number;
  submitted_at?: string;
  updated_at: string;
  disbursement_status?: DisbursementStatus;
  handed_off?: boolean;
}

export interface IApplicationsResponseDto {
  items: IApplicationListItemDto[];
}

export interface IApprovedTermsDto {
  amount: string;
  term_months: number;
  annual_rate: number;
  monthly_payment?: string;
  product_id?: string;
  product_name?: string;
}

export interface IScheduleRowDto {
  number: number;
  date: string;
  payment: string;
  principal: string;
  interest: string;
  balance: string;
}

export interface IScheduleDto {
  next_payment_date: string;
  monthly_payment: string;
  total_payment: string;
  overpayment: string;
  months: number;
  rows: IScheduleRowDto[];
}

interface IPersonRefDto {
  id: string;
  full_name: string;
  position: string;
}

export interface ICreditApplicationDto {
  id: string;
  number: number;
  product: IProductRefDto;
  status: ApplicationStatus;
  application_version: number;
  processing: { stage?: ProcessingStage; status?: ProcessingStatus };
  form: IApplicationFormDto;
  field_errors: { field: string; code: string; message: string }[];
  annuity?: { monthly_payment: string };
  amount_label: string;
  term_label: string;
  submitted_at?: string;
  status_changed_at: string;
  created_at: string;
  updated_at: string;
  available_actions: ApplicationAction[];
  open_information_request?: {
    id: string;
    requested_fields: string[];
    message: string;
    created_at: string;
  };
  decision?: {
    outcome: "APPROVED" | "REJECTED";
    client_explanation: string;
    approved_terms?: IApprovedTermsDto;
    differences?: string[];
    decided_at: string;
  };
  disbursement?: {
    status: DisbursementStatus;
    terms: IApprovedTermsDto;
    hand_off?: { signer: IPersonRefDto; by: IPersonRefDto; at: string };
    signed_by?: IPersonRefDto;
    accepted_at?: string;
    signed_at?: string;
    disbursed_at?: string;
    schedule?: IScheduleDto;
  };
}
