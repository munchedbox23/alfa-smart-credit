import { useState } from "react";

import {
  EVENT_TITLES,
  type IEvent,
  type IStaffCase,
  MANUAL_ROUTE_TITLES,
  describeForm,
} from "@entities/staff-application";
import { DossierDocuments } from "@features/dossier-documents";
import { formatDayMonthTime, formatLongDate, formatMonths, formatRubles } from "@shared/lib";
import { WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { CASE_COPY } from "../constants";
import {
  Fact,
  Facts,
  LinkButton,
  Muted,
  Timeline,
  TimelineItem,
  TimelineMeta,
  TimelineTitle,
} from "./styles";

export function ClientFacts(props: { item: IStaffCase }) {
  const { item } = props;
  const facts = describeForm(item.form);
  const { company } = item;

  return (
    <WorkCard>
      <WorkHeading title={CASE_COPY.facts.title} />
      {item.manualRouteReason && (
        <WorkTag $tone="violet">
          {MANUAL_ROUTE_TITLES[item.manualRouteReason] ?? item.manualRouteReason}
        </WorkTag>
      )}
      <Facts>
        {facts.map((fact) => (
          <Fact key={fact.key}>
            <dt>{fact.title}</dt>
            <dd>{fact.value}</dd>
          </Fact>
        ))}
      </Facts>
      <WorkHeading title={CASE_COPY.facts.company} />
      <Facts>
        <Fact>
          <dt>Форма</dt>
          <dd>{company.legalForm}</dd>
        </Fact>
        <Fact>
          <dt>Деятельность</dt>
          <dd>{company.activity || "—"}</dd>
        </Fact>
        <Fact>
          <dt>Регион</dt>
          <dd>{company.region || "—"}</dd>
        </Fact>
        <Fact>
          <dt>Дата регистрации</dt>
          <dd>{company.registrationDate ? formatLongDate(company.registrationDate) : "—"}</dd>
        </Fact>
        {item.personalLimit !== undefined && (
          <Fact>
            <dt>{CASE_COPY.facts.limit}</dt>
            <dd>{formatRubles(item.personalLimit)}</dd>
          </Fact>
        )}
      </Facts>
    </WorkCard>
  );
}

export function OfferCard(props: { item: IStaffCase }) {
  const { item } = props;
  const { disbursement: disb, decision } = item;

  if (!disb || !decision?.terms) {
    return null;
  }

  const { terms } = disb;
  const copy = CASE_COPY.offer;

  return (
    <WorkCard>
      <WorkHeading title={copy.title} />
      <WorkTag $tone={disb.status === "DISBURSED" ? "green" : "violet"} $dot>
        {copy.status[disb.status] ?? disb.status}
      </WorkTag>
      <Facts>
        <Fact>
          <dt>{copy.amount}</dt>
          <dd>{formatRubles(terms.amount)}</dd>
        </Fact>
        <Fact>
          <dt>{copy.term}</dt>
          <dd>{formatMonths(terms.termMonths)}</dd>
        </Fact>
        <Fact>
          <dt>{copy.rate}</dt>
          <dd>{terms.annualRate}%</dd>
        </Fact>
        {terms.monthlyPayment !== undefined && (
          <Fact>
            <dt>{copy.payment}</dt>
            <dd>{formatRubles(Math.round(terms.monthlyPayment))}</dd>
          </Fact>
        )}
      </Facts>
      {disb.handOff && (
        <Muted>{copy.handOff(disb.handOff.by.fullName, disb.handOff.signer.fullName)}</Muted>
      )}
      {disb.signedBy && <Muted>{copy.signedBy(disb.signedBy.fullName)}</Muted>}
    </WorkCard>
  );
}

const PREVIEW = 7;

export function Journal(props: { events: readonly IEvent[] | undefined }) {
  const { events } = props;
  const [expanded, setExpanded] = useState(false);
  const copy = CASE_COPY.journal;

  if (!events) {
    return null;
  }

  const ordered = [...events].reverse();
  const shown = expanded ? ordered : ordered.slice(0, PREVIEW);

  return (
    <WorkCard>
      <WorkHeading title={copy.title} />
      {ordered.length === 0 ? (
        <Muted>{copy.empty}</Muted>
      ) : (
        <Timeline>
          {shown.map((event) => (
            <TimelineItem key={event.id}>
              <TimelineTitle>{EVENT_TITLES[event.code] ?? event.message}</TimelineTitle>
              <TimelineMeta>
                {formatDayMonthTime(event.createdAt)} · {actorTitle(event.actor)}
              </TimelineMeta>
            </TimelineItem>
          ))}
        </Timeline>
      )}
      {ordered.length > PREVIEW && (
        <div>
          <LinkButton type="button" onClick={() => setExpanded((value) => !value)}>
            {expanded ? copy.less : copy.more(ordered.length)}
          </LinkButton>
        </div>
      )}
    </WorkCard>
  );
}

function actorTitle(actor: string) {
  switch (actor) {
    case "SYSTEM":
      return "система";
    case "MANAGER":
      return "сотрудник банка";
    default:
      return "клиент";
  }
}

export function ClientDocuments(props: { applicationId: string }) {
  return (
    <WorkCard>
      <WorkHeading title="Документы клиента" />
      <DossierDocuments applicationId={props.applicationId} canUpload={false} showLead={false} />
    </WorkCard>
  );
}
