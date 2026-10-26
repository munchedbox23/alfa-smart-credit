export type QueueGroup = "review" | "client" | "system" | "done";

export interface IStaffRowDto {
  id: string;
  number: number;
  group: QueueGroup;
  status: string;
  status_label: string;
  stage: string;
  product: { id: string; name: string; family: string };
  company_name: string;
  company_inn: string;
  requested_amount?: string;
  requested_term_months?: number;
  status_changed_at: string;
  submitted_at?: string;
  assigned_manager_id?: string;
  assigned_to?: string;
  mine: boolean;
  sla_breached: boolean;
  technical_error: boolean;
  manual_route_reason?: string;
  unread_chat_count: number;
  primary_action: string;
  ml_score: number | null;
  ml_recommendation?: string;
}

export interface IQueuePageDto {
  items: IStaffRowDto[];
  page: number;
  size: number;
  total_elements: number;
  total_pages: number;
  has_next: boolean;
  counts_by_group: Record<QueueGroup, number>;
  mine_count: number;
  review_overdue_count: number;
}

export interface IQueueParams {
  group: QueueGroup;
  q: string;
  sort: string;
  page: number;
  size: number;
  assignee: string;
}

export interface ITermsDto {
  amount: string;
  term_months: number;
  annual_rate: number;
  monthly_payment?: string;
  product_id?: string;
  product_name?: string;
}

export interface IProductOptionDto {
  id: string;
  name: string;
  family: string;
  min_amount: string;
  max_amount: string;
  personal_limit: string;
  allowed_terms_months: number[];
  annual_rate: number;
  has_annuity: boolean;
}

export interface IAdviceItemDto {
  code: string;
  kind: "STOP" | "RISK" | "CHECK" | "ASK" | "OPTION" | "INFO";
  title: string;
  text: string;
  because: string[];
  fields?: string[];
  terms?: ITermsDto;
}

export interface IAdviceDto {
  engine: string;
  policy_version: string;
  rules_fired: number;
  rules_total: number;
  verdict: string;
  items: IAdviceItemDto[];
  recommendation: {
    action: "APPROVE" | "COUNTER_OFFER" | "REJECT" | "REQUEST_INFO";
    terms?: ITermsDto;
    fields?: string[];
    notes: string[];
  };
}

export interface IStageRunDto {
  stage: string;
  attempt: number;
  status: string;
  started_at?: string;
  finished_at?: string;
  duration_ms?: number;
  error_code?: string;
  summary?: string;
  versions?: Record<string, string>;
}

export interface ICheckDto {
  code: string;
  result: "PASS" | "FAIL" | "UNKNOWN";
  required_for_approval: boolean;
  reason_code?: string;
  summary: string;
  source: string;
  rules_version: string;
  checked_at: string;
  current: boolean;
}

export interface IExternalCheckDto {
  source: "EGRUL" | "FNS_TRANSPARENT" | "BKI";
  status: "OK" | "WARN" | "ALERT" | "UNAVAILABLE";
  title: string;
  summary: string;
  facts: { label: string; value: string }[];
  simulated: boolean;
  checked_at: string;
}

export interface IAssessmentDto {
  analysis_run_id: string;
  mode: string;
  outcome: string;
  skip_reason?: string;
  model_id?: string;
  model_version?: string;
  assessment_type?: string;
  score: number | null;
  score_meaning?: string;
  recommendation?: string;
  findings: string[];
  missing_fields: string[];
  limitations: string[];
  current: boolean;
  created_at: string;
}

export interface IInfoRequestDto {
  id: string;
  status: "OPEN" | "ANSWERED" | "CANCELLED";
  requested_fields: string[];
  message: string;
  created_at: string;
  answered_at?: string;
  reason_code?: string;
}

export interface IDiscrepancyDto {
  field: string;
  label: string;
  declared: string;
  bank: string;
  difference_percent?: number;
}

export interface IInternalDto {
  company: {
    id: string;
    inn: string;
    name: string;
    legal_form: string;
    activity: string;
    region: string;
    registration_date: string;
  };
  financials: {
    confirmed_monthly_receipts: string | null;
    monthly_operating_expenses: string | null;
    known_monthly_debt_payment: string | null;
    period: string;
    source: string;
    coverage: string;
  };
  assigned_manager_id?: string;
  manual_route_locked: boolean;
  manual_route_reason?: string;
  approval_blockers: string[];
  stages: IStageRunDto[];
  checks: ICheckDto[];
  assessments: IAssessmentDto[];
  external_checks?: IExternalCheckDto[];
  info_requests: IInfoRequestDto[];
  coverage?: { ratio: number; threshold: number };
  advice?: IAdviceDto;
  discrepancies: IDiscrepancyDto[];
  policy_version?: string;
  personal_limit?: string;
  unread_chat_count: number;
  alternative_products?: IProductOptionDto[];
}

export interface IStaffDecisionDto {
  source?: "AUTOMATIC" | "MANAGER";
  reason_code?: string;
  internal_comment?: string;
  decided_by?: string;
  policy_version?: string;
  override?: boolean;
}

export interface IPersonDto {
  id: string;
  full_name: string;
  position: string;
}

export interface IStaffCaseDto {
  id: string;
  number: number;
  product: { id: string; name: string; family: string };
  status: string;
  application_version: number;
  processing: { stage?: string; status?: string };
  form: Record<string, string | number | boolean | string[] | undefined>;
  submitted_at?: string;
  status_changed_at: string;
  created_at: string;
  available_actions: string[];
  decision?: {
    outcome: "APPROVED" | "REJECTED";
    client_explanation: string;
    approved_terms?: ITermsDto;
    differences?: string[];
    decided_at: string;
  } & IStaffDecisionDto;
  disbursement?: {
    status: string;
    terms: ITermsDto;
    hand_off?: { signer: IPersonDto; by: IPersonDto; at: string };
    signed_by?: IPersonDto;
    accepted_at?: string;
    signed_at?: string;
    disbursed_at?: string;
  };
  internal: IInternalDto;
}

export interface IEventDto {
  id: number;
  code: string;
  message: string;
  from_status?: string;
  to_status?: string;
  actor: string;
  created_at: string;
  details?: Record<string, unknown>;
}

export interface IAnalyticsDto {
  date_from: string;
  date_to: string;
  funnel: { code: string; title: string; applications: number }[];
  stage_times: {
    status: string;
    title: string;
    median_minutes: number | null;
    average_minutes: number | null;
    transitions: number;
  }[];
  automatic_outcomes: { outcome: string; decisions: number }[];
  manual_outcomes: { outcome: string; decisions: number }[];
  manual_routed: number;
  manual_overrides: number;
  current_statuses: Record<string, number>;
  disbursed_amount: string;
  review_overdue: number;
}

export interface IPolicyDto {
  version: string;
  active: boolean;
  auto_max_amount: string;
  min_coverage_ratio: number;
  max_tranche_term_months: number;
  max_receipt_days: number;
  note?: string;
  created_by?: string;
  created_at: string;
}

export interface IProductVersionDto {
  version: number;
  name: string;
  description: string;
  min_amount: string;
  max_amount: string;
  allowed_terms_months: number[];
  annual_rate: number;
  route: "AUTO_ELIGIBLE" | "MANAGER_ONLY";
  active: boolean;
  note?: string;
  created_by?: string;
  created_at: string;
}

export interface IStaffProductDto {
  id: string;
  family: string;
  secured: boolean;
  current: IProductVersionDto;
  version_count: number;
}
