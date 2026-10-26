import { formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink } from "@shared/ui";

import { ASSISTANT_COPY } from "../constants";
import type { IEvidence } from "../lib";
import {
  EvidenceActions,
  EvidenceFact,
  EvidenceFacts,
  EvidenceNote,
  EvidenceSummary,
  EvidenceTag,
  EvidenceWrap,
  Note,
} from "./styles";

interface IProps {
  evidence: IEvidence;
}

export function EvidenceBlock(props: IProps) {
  const { evidence } = props;
  const copy = ASSISTANT_COPY.evidence;
  const hasDetails = evidence.facts.length + evidence.reasons.length > 0;

  return (
    <EvidenceWrap>
      {hasDetails && (
        <details>
          <EvidenceSummary>{copy.title}</EvidenceSummary>
          <EvidenceNote>{copy.note}</EvidenceNote>
          <EvidenceFacts>
            {evidence.facts.map((fact) => (
              <EvidenceFact key={fact.id}>
                <span>
                  {fact.label}: <strong>{fact.value}</strong>
                </span>
                <EvidenceTag $kind={fact.provenance}>
                  {copy.provenance[fact.provenance]}
                </EvidenceTag>
              </EvidenceFact>
            ))}
            {evidence.reasons.map((reason) => (
              <EvidenceFact key={reason.code}>
                <span>
                  {copy.reasons}: {reason.label}
                </span>
                <EvidenceTag $kind="bank_rules">{copy.provenance.bank_rules}</EvidenceTag>
              </EvidenceFact>
            ))}
          </EvidenceFacts>
        </details>
      )}
      {evidence.actions.length > 0 && (
        <EvidenceActions>
          {evidence.actions.map((action) => (
            <ActionLink
              key={`${action.productId}-${action.amount}-${action.termMonths}`}
              variant="secondary"
              block
              to={CABINET_PATHS.newApplication({
                productId: action.productId,
                amount: action.amount,
                term: action.termMonths,
              })}
            >
              {action.label} · {formatRubles(action.amount)} на {action.termMonths} мес.
            </ActionLink>
          ))}
          <Note>{copy.actionNote}</Note>
        </EvidenceActions>
      )}
    </EvidenceWrap>
  );
}
