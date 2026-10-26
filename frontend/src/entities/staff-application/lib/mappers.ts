import { kopecksToRubles } from "@shared/lib";

import type {
  IAdviceDto,
  IAnalyticsDto,
  IEventDto,
  IPolicyDto,
  IProductVersionDto,
  IQueuePageDto,
  IStaffCaseDto,
  IStaffProductDto,
  IStaffRowDto,
  ITermsDto,
} from "../api";
import type {
  IAdvice,
  IAnalytics,
  IEvent,
  IPolicy,
  IProductVersion,
  IQueuePage,
  IStaffCase,
  IStaffProduct,
  IStaffRow,
  ITerms,
} from "../model/types";

function rubles(value?: string | null) {
  return value === undefined || value === null ? undefined : kopecksToRubles(value);
}

export function mapTerms(dto: ITermsDto): ITerms {
  return {
    amount: kopecksToRubles(dto.amount),
    termMonths: dto.term_months,
    annualRate: dto.annual_rate,
    monthlyPayment: rubles(dto.monthly_payment),
    productId: dto.product_id,
    productName: dto.product_name,
  };
}

function mapRow(dto: IStaffRowDto): IStaffRow {
  return {
    id: dto.id,
    number: dto.number,
    group: dto.group,
    status: dto.status,
    statusLabel: dto.status_label,
    stage: dto.stage,
    productName: dto.product.name,
    companyName: dto.company_name,
    companyInn: dto.company_inn,
    requestedAmount: rubles(dto.requested_amount),
    requestedTermMonths: dto.requested_term_months,
    statusChangedAt: dto.status_changed_at,
    assignedManagerId: dto.assigned_manager_id,
    assignedTo: dto.assigned_to,
    mine: dto.mine,
    slaBreached: dto.sla_breached,
    technicalError: dto.technical_error,
    unreadChat: dto.unread_chat_count,
    primaryAction: dto.primary_action,
    modelScore: dto.ml_score ?? null,
    modelRecommendation: dto.ml_recommendation,
  };
}

export function mapQueuePage(dto: IQueuePageDto): IQueuePage {
  return {
    items: dto.items.map(mapRow),
    page: dto.page,
    size: dto.size,
    totalElements: dto.total_elements,
    totalPages: dto.total_pages,
    hasNext: dto.has_next,
    counts: dto.counts_by_group,
    mineCount: dto.mine_count,
    reviewOverdue: dto.review_overdue_count,
  };
}

function mapAdvice(dto: IAdviceDto): IAdvice {
  return {
    engine: dto.engine,
    policyVersion: dto.policy_version,
    rulesFired: dto.rules_fired,
    rulesTotal: dto.rules_total,
    verdict: dto.verdict,
    items: dto.items.map((item) => ({
      code: item.code,
      kind: item.kind,
      title: item.title,
      text: item.text,
      because: item.because ?? [],
      fields: item.fields ?? [],
      terms: item.terms && mapTerms(item.terms),
    })),
    action: dto.recommendation.action,
    terms: dto.recommendation.terms && mapTerms(dto.recommendation.terms),
    fields: dto.recommendation.fields ?? [],
    notes: dto.recommendation.notes ?? [],
  };
}

export function mapStaffCase(dto: IStaffCaseDto): IStaffCase {
  const { internal, decision, disbursement } = dto;
  const personal = internal.personal_limit;

  return {
    id: dto.id,
    number: dto.number,
    productId: dto.product.id,
    productName: dto.product.name,
    status: dto.status,
    version: dto.application_version,
    processingStatus: dto.processing.status,
    form: dto.form,
    submittedAt: dto.submitted_at,
    statusChangedAt: dto.status_changed_at,
    createdAt: dto.created_at,
    actions: dto.available_actions,
    decision: decision && {
      outcome: decision.outcome,
      clientExplanation: decision.client_explanation,
      terms: decision.approved_terms && mapTerms(decision.approved_terms),
      differences: decision.differences ?? [],
      decidedAt: decision.decided_at,
      automatic: decision.source === "AUTOMATIC",
      reasonCode: decision.reason_code,
      internalComment: decision.internal_comment,
      override: decision.override ?? false,
      policyVersion: decision.policy_version,
    },
    disbursement: disbursement && {
      status: disbursement.status,
      terms: mapTerms(disbursement.terms),
      handOff: disbursement.hand_off && {
        signer: {
          id: disbursement.hand_off.signer.id,
          fullName: disbursement.hand_off.signer.full_name,
          position: disbursement.hand_off.signer.position,
        },
        by: {
          id: disbursement.hand_off.by.id,
          fullName: disbursement.hand_off.by.full_name,
          position: disbursement.hand_off.by.position,
        },
        at: disbursement.hand_off.at,
      },
      signedBy: disbursement.signed_by && {
        id: disbursement.signed_by.id,
        fullName: disbursement.signed_by.full_name,
        position: disbursement.signed_by.position,
      },
      acceptedAt: disbursement.accepted_at,
      signedAt: disbursement.signed_at,
      disbursedAt: disbursement.disbursed_at,
    },
    company: {
      id: internal.company.id,
      inn: internal.company.inn,
      name: internal.company.name,
      legalForm: internal.company.legal_form,
      activity: internal.company.activity,
      region: internal.company.region,
      registrationDate: internal.company.registration_date,
    },
    bankFinancials: {
      receipts: rubles(internal.financials.confirmed_monthly_receipts),
      expenses: rubles(internal.financials.monthly_operating_expenses),
      debt: rubles(internal.financials.known_monthly_debt_payment),
      period: internal.financials.period,
      source: internal.financials.source,
    },
    assignedManagerId: internal.assigned_manager_id,
    manualRouteReason: internal.manual_route_reason,
    blockers: internal.approval_blockers ?? [],
    stages: (internal.stages ?? []).map((stage) => ({
      stage: stage.stage,
      attempt: stage.attempt,
      status: stage.status,
      startedAt: stage.started_at,
      durationMs: stage.duration_ms,
      errorCode: stage.error_code,
      summary: stage.summary,
    })),
    checks: (internal.checks ?? []).map((check) => ({
      code: check.code,
      result: check.result,
      required: check.required_for_approval,
      summary: check.summary,
      source: check.source,
      rulesVersion: check.rules_version,
      current: check.current,
    })),
    externalChecks: (internal.external_checks ?? []).map((check) => ({
      source: check.source,
      status: check.status,
      title: check.title,
      summary: check.summary,
      facts: check.facts ?? [],
      simulated: check.simulated,
      checkedAt: check.checked_at,
    })),
    assessments: (internal.assessments ?? []).map((assessment) => ({
      mode: assessment.mode,
      outcome: assessment.outcome,
      skipReason: assessment.skip_reason,
      modelId: assessment.model_id,
      modelVersion: assessment.model_version,
      score: assessment.score,
      scoreMeaning: assessment.score_meaning,
      recommendation: assessment.recommendation,
      missingFields: assessment.missing_fields ?? [],
      findings: assessment.findings,
      limitations: assessment.limitations,
      current: assessment.current,
    })),
    infoRequests: (internal.info_requests ?? []).map((request) => ({
      id: request.id,
      status: request.status,
      fields: request.requested_fields,
      message: request.message,
      createdAt: request.created_at,
      answeredAt: request.answered_at,
    })),
    coverage: internal.coverage,
    advice: internal.advice && mapAdvice(internal.advice),
    discrepancies: (internal.discrepancies ?? []).map((item) => ({
      field: item.field,
      label: item.label,
      declared: item.declared,
      bank: item.bank,
      differencePercent: item.difference_percent,
    })),
    policyVersion: internal.policy_version,
    personalLimit: personal === undefined ? undefined : kopecksToRubles(personal),
    unreadChat: internal.unread_chat_count,
    alternatives: (internal.alternative_products ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      family: item.family,
      minAmount: kopecksToRubles(item.min_amount),
      maxAmount: kopecksToRubles(item.max_amount),
      personalLimit: kopecksToRubles(item.personal_limit),
      terms: item.allowed_terms_months,
      annualRate: item.annual_rate,
      hasAnnuity: item.has_annuity,
    })),
  };
}

export function mapEvent(dto: IEventDto): IEvent {
  return {
    id: dto.id,
    code: dto.code,
    message: dto.message,
    actor: dto.actor,
    createdAt: dto.created_at,
    toStatus: dto.to_status,
  };
}

export function mapAnalytics(dto: IAnalyticsDto): IAnalytics {
  return {
    funnel: dto.funnel,
    stageTimes: dto.stage_times.map((item) => ({
      status: item.status,
      title: item.title,
      median: item.median_minutes ?? 0,
      average: item.average_minutes ?? 0,
      transitions: item.transitions,
    })),
    automatic: dto.automatic_outcomes,
    manual: dto.manual_outcomes,
    manualRouted: dto.manual_routed,
    overrides: dto.manual_overrides,
    currentStatuses: dto.current_statuses,
    disbursedAmount: kopecksToRubles(dto.disbursed_amount),
    reviewOverdue: dto.review_overdue,
  };
}

export function mapPolicy(dto: IPolicyDto): IPolicy {
  return {
    version: dto.version,
    active: dto.active,
    autoMaxAmount: kopecksToRubles(dto.auto_max_amount),
    minCoverageRatio: dto.min_coverage_ratio,
    maxTrancheTermMonths: dto.max_tranche_term_months,
    maxReceiptDays: dto.max_receipt_days,
    note: dto.note,
    createdBy: dto.created_by,
    createdAt: dto.created_at,
  };
}

export function mapProductVersion(dto: IProductVersionDto): IProductVersion {
  return {
    version: dto.version,
    name: dto.name,
    description: dto.description,
    minAmount: kopecksToRubles(dto.min_amount),
    maxAmount: kopecksToRubles(dto.max_amount),
    terms: dto.allowed_terms_months,
    annualRate: dto.annual_rate,
    route: dto.route,
    active: dto.active,
    note: dto.note,
    createdBy: dto.created_by,
    createdAt: dto.created_at,
  };
}

export function mapStaffProduct(dto: IStaffProductDto): IStaffProduct {
  return {
    id: dto.id,
    family: dto.family,
    secured: dto.secured,
    current: mapProductVersion(dto.current),
    versionCount: dto.version_count,
  };
}
