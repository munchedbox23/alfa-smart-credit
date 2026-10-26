import { kopecksToRubles } from "@shared/lib";

import type { IEvidenceDto, Provenance } from "../api/send-assistant-message";

export interface IEvidenceFact {
  id: string;
  label: string;
  value: string;
  provenance: Provenance;
}

export interface IEvidenceAction {
  label: string;
  productId: string;
  amount: number;
  termMonths: number;
}

export interface IEvidence {
  versions: readonly { key: string; value: string }[];
  facts: readonly IEvidenceFact[];
  reasons: readonly { code: string; label: string }[];
  actions: readonly IEvidenceAction[];
}

export function mapEvidence(dto?: IEvidenceDto): IEvidence | undefined {
  if (!dto) {
    return undefined;
  }
  const evidence: IEvidence = {
    versions: Object.entries(dto.versions ?? {}).map(([key, value]) => ({ key, value })),
    facts: (dto.facts ?? []).map(({ id, label, value, provenance }) => ({
      id,
      label,
      value,
      provenance,
    })),
    reasons: (dto.reasons ?? []).map(({ code, label }) => ({ code, label })),
    actions: (dto.actions ?? []).map((action) => ({
      label: action.label,
      productId: action.product_id,
      amount: kopecksToRubles(action.amount),
      termMonths: action.term_months,
    })),
  };

  return evidence.facts.length + evidence.reasons.length + evidence.actions.length === 0
    ? undefined
    : evidence;
}
