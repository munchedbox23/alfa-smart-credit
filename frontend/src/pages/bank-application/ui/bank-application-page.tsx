import { useState } from "react";

import { useParams } from "react-router-dom";

import { useSession } from "@entities/session";
import { type ITerms, useStaffCase, useStaffEvents } from "@entities/staff-application";
import { ApplicationChat } from "@features/application-chat";
import { ApiError } from "@shared/api";
import { UiIcon } from "@shared/assets";
import { useNow } from "@shared/hooks";
import { BANK_PATHS } from "@shared/routes";
import { PageLoader, WorkButton, WorkEmpty } from "@shared/ui";

import { CASE_COPY } from "../constants";
import { AdvicePanel } from "./advice-panel";
import { ClientDocuments, ClientFacts, Journal, OfferCard } from "./aside";
import { CaseHead } from "./case-head";
import { ChecksPanel } from "./checks-panel";
import { DataPanel } from "./data-panel";
import { DecisionDesk, type DeskDialog } from "./decision-desk";
import { ApproveDialog } from "./dialogs/approve-dialog";
import { CounterDialog } from "./dialogs/counter-dialog";
import { InfoDialog } from "./dialogs/info-dialog";
import { RejectDialog } from "./dialogs/reject-dialog";
import { ExternalPanel } from "./external-panel";
import { Back, Column, Layout, Page } from "./styles";

const NOT_FOUND = 404;

export function BankApplicationPage() {
  const { applicationId = "" } = useParams();
  const { user } = useSession();
  const query = useStaffCase(applicationId);
  const events = useStaffEvents(applicationId);
  const now = useNow();
  const [dialog, setDialog] = useState<DeskDialog | null>(null);
  const [counterTerms, setCounterTerms] = useState<ITerms | undefined>();
  const item = query.data;

  if (!user) {
    return null;
  }

  if (query.isPending) {
    return <PageLoader label={CASE_COPY.loading} />;
  }

  if (!item) {
    const missing = query.error instanceof ApiError && query.error.status === NOT_FOUND;

    return (
      <Page>
        <Back to={BANK_PATHS.queue}>
          <UiIcon name="arrowLeft" size={16} />
          {CASE_COPY.back}
        </Back>
        <WorkEmpty
          title={missing ? "Заявка не найдена" : CASE_COPY.loadError}
          text={missing ? CASE_COPY.notFound : undefined}
          action={
            missing ? undefined : (
              <WorkButton $kind="ghost" onClick={() => void query.refetch()}>
                {CASE_COPY.retry}
              </WorkButton>
            )
          }
        />
      </Page>
    );
  }

  const assigneeName = item.assignedManagerId === user.id ? user.fullName : undefined;
  const mine = item.assignedManagerId === user.id;
  const canApply = mine && user.canDecide && item.actions.includes("counter_offer");
  const closeDialog = () => {
    setDialog(null);
    setCounterTerms(undefined);
  };

  return (
    <Page>
      <Back to={BANK_PATHS.queue}>
        <UiIcon name="arrowLeft" size={16} />
        {CASE_COPY.back}
      </Back>
      <CaseHead item={item} now={now} userId={user.id} assigneeName={assigneeName} />
      <Layout>
        <Column>
          <DecisionDesk
            item={item}
            userId={user.id}
            canDecide={user.canDecide}
            assigneeName={assigneeName}
            onOpen={setDialog}
          />
          {item.advice && (
            <AdvicePanel
              items={item.advice.items}
              engine={item.advice.engine}
              canApply={canApply}
              onApply={(terms) => {
                setCounterTerms(terms);
                setDialog("counter");
              }}
            />
          )}
          <DataPanel item={item} />
          <ExternalPanel item={item} />
          <ChecksPanel item={item} />
          <ApplicationChat applicationId={item.id} perspective="staff" />
        </Column>
        <Column>
          <ClientFacts item={item} />
          <OfferCard item={item} />
          <ClientDocuments applicationId={item.id} />
          <Journal events={events.data} />
        </Column>
      </Layout>
      {dialog === "approve" && <ApproveDialog item={item} onClose={closeDialog} />}
      {dialog === "counter" && (
        <CounterDialog item={item} initial={counterTerms} onClose={closeDialog} />
      )}
      {dialog === "reject" && <RejectDialog item={item} onClose={closeDialog} />}
      {dialog === "info" && <InfoDialog item={item} onClose={closeDialog} />}
    </Page>
  );
}
