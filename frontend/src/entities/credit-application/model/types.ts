export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "AUTO_REVIEW"
  | "MANUAL_REVIEW"
  | "WAITING_FOR_CLIENT"
  | "APPROVED"
  | "REJECTED";

export type ProcessingStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "SKIPPED";

export type ProcessingStage = "INTAKE" | "PREPARATION" | "CHECKS" | "ML" | "RULES" | "FINALIZE";

export type DisbursementStatus = "OFFER_PENDING" | "OFFER_ACCEPTED" | "SIGNED" | "DISBURSED";

export type ApplicationPurpose =
  "WORKING_CAPITAL" | "CASH_GAP" | "SEASONAL_PURCHASE" | "EQUIPMENT" | "OTHER";

export type ApplicationAction =
  "edit" | "submit" | "respond" | "accept_offer" | "sign" | "hand_off";

export interface IApplicationForm {
  needPurpose?: ApplicationPurpose;
  needText?: string;
  requestedAmount?: number;
  requestedTermMonths?: number;
  fundsNeededBy?: string;
  notUrgent?: boolean;
  desiredMonthlyPayment?: number;
  collateralAvailable?: boolean;
  collateralType?: string;
  estimatedCollateralValue?: number;
  trancheTermMonths?: number;
  expectedReceiptAmount?: number;
  expectedReceiptDate?: string;
  confirmedMonthlyReceipts?: number;
  monthlyOperatingExpenses?: number;
  knownMonthlyDebtPayment?: number;
}

export interface IProductRef {
  id: string;
  name: string;
  family: string;
}

export interface IApplicationListItem {
  id: string;
  number: number;
  title: string;
  product: IProductRef;
  requestedAmount?: number;
  requestedTermMonths?: number;
  status: ApplicationStatus;
  version: number;
  submittedAt?: string;
  updatedAt: string;
  disbursementStatus?: DisbursementStatus;
  handedOff: boolean;
}

export interface IApprovedTerms {
  amount: number;
  termMonths: number;
  annualRate: number;
  monthlyPayment?: number;
  productId?: string;
  productName?: string;
}

export interface IApplicationDecision {
  outcome: "APPROVED" | "REJECTED";
  clientExplanation: string;
  approvedTerms?: IApprovedTerms;
  differences: readonly string[];
  decidedAt: string;
}

export interface IInformationRequest {
  id: string;
  requestedFields: readonly string[];
  message: string;
  createdAt: string;
}

export interface IPersonRef {
  id: string;
  fullName: string;
  position: string;
}

export interface IHandOff {
  signer: IPersonRef;
  by: IPersonRef;
  at: string;
}

export interface IScheduleRow {
  number: number;
  date: string;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface ISchedulePreview {
  nextPaymentDate: string;
  monthlyPayment: number;
  totalPayment: number;
  overpayment: number;
  months: number;
  rows: readonly IScheduleRow[];
}

export interface IDisbursement {
  status: DisbursementStatus;
  terms: IApprovedTerms;
  handOff?: IHandOff;
  signedBy?: IPersonRef;
  acceptedAt?: string;
  signedAt?: string;
  disbursedAt?: string;
  schedule?: ISchedulePreview;
}

export interface IFieldError {
  field: string;
  message: string;
}

export interface ICreditApplication {
  id: string;
  number: number;
  product: IProductRef;
  status: ApplicationStatus;
  version: number;
  processing: { stage?: ProcessingStage; status?: ProcessingStatus };
  form: IApplicationForm;
  fieldErrors: readonly IFieldError[];
  amountLabel: string;
  termLabel: string;
  monthlyPayment?: number;
  submittedAt?: string;
  statusChangedAt: string;
  createdAt: string;
  updatedAt: string;
  availableActions: readonly ApplicationAction[];
  infoRequest?: IInformationRequest;
  decision?: IApplicationDecision;
  disbursement?: IDisbursement;
}
