import { useState } from "react";

import { useSession } from "@entities/session";
import { type IPolicy, usePolicies } from "@entities/staff-application";
import { formatLongDate, formatRubles, pluralize } from "@shared/lib";
import { PageLoader, WorkButton, WorkCard, WorkEmpty, WorkHeading, WorkTag } from "@shared/ui";

import { RULES_COPY } from "../constants";
import { PolicyDialog } from "./policy-dialog";
import {
  Head,
  HeadText,
  History,
  Lead,
  Meta,
  Note,
  Page,
  Param,
  ParamHint,
  ParamTitle,
  ParamValue,
  Params,
  Title,
  Values,
  Version,
  VersionHead,
  VersionName,
} from "./styles";

function Summary(props: { policy: IPolicy }) {
  const { policy } = props;
  const { params } = RULES_COPY;

  return (
    <Params>
      <Param>
        <ParamTitle>{params.autoMax.title}</ParamTitle>
        <ParamValue>{formatRubles(policy.autoMaxAmount)}</ParamValue>
        <ParamHint>{params.autoMax.hint}</ParamHint>
      </Param>
      <Param>
        <ParamTitle>{params.coverage.title}</ParamTitle>
        <ParamValue>{policy.minCoverageRatio.toFixed(2)}</ParamValue>
        <ParamHint>{params.coverage.hint}</ParamHint>
      </Param>
      <Param>
        <ParamTitle>{params.tranche.title}</ParamTitle>
        <ParamValue>{policy.maxTrancheTermMonths}</ParamValue>
        <ParamHint>{params.tranche.hint}</ParamHint>
      </Param>
      <Param>
        <ParamTitle>{params.receipt.title}</ParamTitle>
        <ParamValue>{policy.maxReceiptDays}</ParamValue>
        <ParamHint>{params.receipt.hint}</ParamHint>
      </Param>
    </Params>
  );
}

export function BankRulesPage() {
  const { user } = useSession();
  const query = usePolicies();
  const [editing, setEditing] = useState(false);
  const policies = query.data;
  const active = policies?.find((policy) => policy.active);

  return (
    <Page>
      <Head>
        <HeadText>
          <Title>{RULES_COPY.title}</Title>
          <Lead>{RULES_COPY.lead}</Lead>
        </HeadText>
        {user?.canManagePolicy && active && (
          <WorkButton onClick={() => setEditing(true)}>{RULES_COPY.create}</WorkButton>
        )}
      </Head>
      {query.isPending && <PageLoader label="Загружаем правила…" />}
      {query.isError && !policies && (
        <WorkEmpty
          title={RULES_COPY.loadError}
          action={
            <WorkButton $kind="ghost" onClick={() => void query.refetch()}>
              {RULES_COPY.retry}
            </WorkButton>
          }
        />
      )}
      {active && (
        <WorkCard>
          <WorkHeading
            title={active.version}
            action={
              <WorkTag $tone="green" $dot>
                {RULES_COPY.active}
              </WorkTag>
            }
          />
          <Summary policy={active} />
          {active.note && <Note>{active.note}</Note>}
          {!user?.canManagePolicy && <Meta>{RULES_COPY.readOnly}</Meta>}
        </WorkCard>
      )}
      {policies && policies.length > 0 && (
        <WorkCard>
          <WorkHeading
            title={RULES_COPY.history}
            note={`${policies.length} ${pluralize(policies.length, ["версия", "версии", "версий"])}`}
          />
          <History>
            {policies.map((policy) => (
              <Version key={policy.version}>
                <VersionHead>
                  <VersionName>{policy.version}</VersionName>
                  {policy.active && <WorkTag $tone="green">{RULES_COPY.active}</WorkTag>}
                  <Meta>
                    {formatLongDate(policy.createdAt)}
                    {policy.createdBy ? ` · ${policy.createdBy}` : ""}
                  </Meta>
                </VersionHead>
                <Values>
                  Порог {formatRubles(policy.autoMaxAmount)} · покрытие{" "}
                  {policy.minCoverageRatio.toFixed(2)} · транш {policy.maxTrancheTermMonths} мес. ·
                  поступление {policy.maxReceiptDays} дн.
                </Values>
                {policy.note && <Meta>{policy.note}</Meta>}
              </Version>
            ))}
          </History>
        </WorkCard>
      )}
      {editing && active && <PolicyDialog current={active} onClose={() => setEditing(false)} />}
    </Page>
  );
}
