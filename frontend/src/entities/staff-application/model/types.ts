import type { QueueGroup } from "../api";

export type { QueueGroup };

export interface ITerms {
  amount: number;
  termMonths: number;
  annualRate: number;
  monthlyPayment?: number;
  productId?: string;
  productName?: string;
}

export interface IProductOption {
  id: string;
  name: string;
  family: string;
  minAmount: number;
  maxAmount: number;
  personalLimit: number;
  terms: readonly number[];
  annualRate: number;
  hasAnnuity: boolean;
}

export interface IStaffRow {
  id: string;
  number: number;
  group: QueueGroup;
  status: string;
  statusLabel: string;
  stage: string;
  productName: string;
  companyName: string;
  companyInn: string;
  requestedAmount?: number;
  requestedTermMonths?: number;
  statusChangedAt: string;
  assignedManagerId?: string;
  assignedTo?: string;
  mine: boolean;
  slaBreached: boolean;
  technicalError: boolean;
  unreadChat: number;
  primaryAction: string;
  modelScore: number | null;
  modelRecommendation?: string;
}

export interface IQueuePage {
  items: IStaffRow[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  counts: Record<QueueGroup, number>;
  mineCount: number;
  reviewOverdue: number;
}

export type AdviceKind = "STOP" | "RISK" | "CHECK" | "ASK" | "OPTION" | "INFO";
export type RecommendedAction = "APPROVE" | "COUNTER_OFFER" | "REJECT" | "REQUEST_INFO";

export interface IAdviceItem {
  code: string;
  kind: AdviceKind;
  title: string;
  text: string;
  because: readonly string[];
  fields: readonly string[];
  terms?: ITerms;
}

export interface IAdvice {
  engine: string;
  policyVersion: string;
  rulesFired: number;
  rulesTotal: number;
  verdict: string;
  items: IAdviceItem[];
  action: RecommendedAction;
  terms?: ITerms;
  fields: readonly string[];
  notes: readonly string[];
}

export interface IStageRun {
  stage: string;
  attempt: number;
  status: string;
  startedAt?: string;
  durationMs?: number;
  errorCode?: string;
  summary?: string;
}

export interface ICheck {
  code: string;
  result: "PASS" | "FAIL" | "UNKNOWN";
  required: boolean;
  summary: string;
  source: string;
  rulesVersion: string;
  current: boolean;
}

export type ExternalStatus = "OK" | "WARN" | "ALERT" | "UNAVAILABLE";

export interface IExternalCheck {
  source: "EGRUL" | "FNS_TRANSPARENT" | "BKI";
  status: ExternalStatus;
  title: string;
  summary: string;
  facts: readonly { label: string; value: string }[];
  simulated: boolean;
  checkedAt: string;
}

export interface IAssessment {
  mode: string;
  outcome: string;
  skipReason?: string;
  modelId?: string;
  modelVersion?: string;
  score: number | null;
  scoreMeaning?: string;
  recommendation?: string;
  missingFields: readonly string[];
  findings: readonly string[];
  limitations: readonly string[];
  current: boolean;
}

export interface IStaffInfoRequest {
  id: string;
  status: "OPEN" | "ANSWERED" | "CANCELLED";
  fields: readonly string[];
  message: string;
  createdAt: string;
  answeredAt?: string;
}

export interface IDiscrepancy {
  field: string;
  label: string;
  declared: string;
  bank: string;
  differencePercent?: number;
}

export interface IFinancials {
  receipts?: number;
  expenses?: number;
  debt?: number;
  period: string;
  source: string;
}

export interface IPerson {
  id: string;
  fullName: string;
  position: string;
}

export interface IStaffDecision {
  outcome: "APPROVED" | "REJECTED";
  clientExplanation: string;
  terms?: ITerms;
  differences: readonly string[];
  decidedAt: string;
  automatic: boolean;
  reasonCode?: string;
  internalComment?: string;
  override: boolean;
  policyVersion?: string;
}

export interface IStaffDisbursement {
  status: string;
  terms: ITerms;
  handOff?: { signer: IPerson; by: IPerson; at: string };
  signedBy?: IPerson;
  acceptedAt?: string;
  signedAt?: string;
  disbursedAt?: string;
}

export interface IStaffCase {
  id: string;
  number: number;
  productId: string;
  productName: string;
  status: string;
  version: number;
  processingStatus?: string;
  form: Record<string, string | number | boolean | string[] | undefined>;
  submittedAt?: string;
  statusChangedAt: string;
  createdAt: string;
  actions: readonly string[];
  decision?: IStaffDecision;
  disbursement?: IStaffDisbursement;
  company: {
    id: string;
    inn: string;
    name: string;
    legalForm: string;
    activity: string;
    region: string;
    registrationDate: string;
  };
  bankFinancials: IFinancials;
  assignedManagerId?: string;
  manualRouteReason?: string;
  blockers: readonly string[];
  stages: IStageRun[];
  checks: ICheck[];
  assessments: IAssessment[];
  externalChecks: IExternalCheck[];
  infoRequests: IStaffInfoRequest[];
  coverage?: { ratio: number; threshold: number };
  advice?: IAdvice;
  discrepancies: IDiscrepancy[];
  policyVersion?: string;
  personalLimit?: number;
  unreadChat: number;
  alternatives: IProductOption[];
}

export interface IEvent {
  id: number;
  code: string;
  message: string;
  actor: string;
  createdAt: string;
  toStatus?: string;
}

export interface IAnalytics {
  funnel: { code: string; title: string; applications: number }[];
  stageTimes: {
    status: string;
    title: string;
    median: number;
    average: number;
    transitions: number;
  }[];
  automatic: { outcome: string; decisions: number }[];
  manual: { outcome: string; decisions: number }[];
  manualRouted: number;
  overrides: number;
  currentStatuses: Record<string, number>;
  disbursedAmount: number;
  reviewOverdue: number;
}

export interface IPolicy {
  version: string;
  active: boolean;
  autoMaxAmount: number;
  minCoverageRatio: number;
  maxTrancheTermMonths: number;
  maxReceiptDays: number;
  note?: string;
  createdBy?: string;
  createdAt: string;
}

export interface IProductVersion {
  version: number;
  name: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  terms: readonly number[];
  annualRate: number;
  route: "AUTO_ELIGIBLE" | "MANAGER_ONLY";
  active: boolean;
  note?: string;
  createdBy?: string;
  createdAt: string;
}

export interface IStaffProduct {
  id: string;
  family: string;
  secured: boolean;
  current: IProductVersion;
  versionCount: number;
}
