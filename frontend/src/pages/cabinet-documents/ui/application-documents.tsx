import { type IApplicationListItem, useApplication } from "@entities/credit-application";
import { OfferDocuments } from "@features/offer-confirmation";
import { formatMonths, formatRubles } from "@shared/lib";
import { Chip } from "@shared/ui";

import { DOCUMENTS_COPY } from "../constants";
import { Group, GroupHead, GroupMeta, GroupTitle } from "./styles";

interface IProps {
  item: IApplicationListItem;
  companyName?: string;
}

function describeState(item: IApplicationListItem) {
  if (item.disbursementStatus === "SIGNED" || item.disbursementStatus === "DISBURSED") {
    return { label: DOCUMENTS_COPY.signed, tone: "success" as const };
  }

  return item.handedOff
    ? { label: DOCUMENTS_COPY.handedOff, tone: "success" as const }
    : { label: DOCUMENTS_COPY.awaiting, tone: "warning" as const };
}

export function ApplicationDocuments(props: IProps) {
  const { item, companyName } = props;
  const { data: application } = useApplication(item.id);
  const state = describeState(item);
  const terms = application?.disbursement?.terms;

  return (
    <Group>
      <GroupHead>
        <div>
          <GroupTitle>{item.title}</GroupTitle>
          {terms && (
            <GroupMeta>
              {formatRubles(terms.amount)} · {formatMonths(terms.termMonths)} · {terms.annualRate}%
              годовых
            </GroupMeta>
          )}
        </div>
        <Chip tone={state.tone}>{state.label}</Chip>
      </GroupHead>
      {application && <OfferDocuments application={application} companyName={companyName} />}
    </Group>
  );
}
