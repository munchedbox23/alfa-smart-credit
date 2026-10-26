import { useState } from "react";

import { Navigate, useParams } from "react-router-dom";

import {
  type ICreditApplication,
  describeNextStep,
  useApplication,
} from "@entities/credit-application";
import { type ISessionUser, useSession } from "@entities/session";
import { ApplicationChat } from "@features/application-chat";
import { DOSSIER_COPY, DossierDocuments } from "@features/dossier-documents";
import { ApiError } from "@shared/api";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, PageLoader } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import { FailureView } from "./failure-view";
import { InformationView } from "./information-view";
import { IssuedView } from "./issued-view";
import { NextStepCard } from "./next-step-card";
import { OfferView } from "./offer-view";
import { ProcessingView, type ReadyKind } from "./processing-view";
import { RejectedView } from "./rejected-view";
import { ReviewView } from "./review-view";
import { SigningView } from "./signing-view";
import { DocumentsCard, DocumentsTitle, Muted, Page, Stacked } from "./styles";

const NOT_FOUND = 404;

function isProcessing(application: ICreditApplication) {
  return application.status === "SUBMITTED" || application.status === "AUTO_REVIEW";
}

function toReadyKind(application: ICreditApplication): ReadyKind | undefined {
  switch (application.status) {
    case "APPROVED":
      return "approved";
    case "REJECTED":
      return "rejected";
    case "WAITING_FOR_CLIENT":
      return "information";
    case "MANUAL_REVIEW":
      return "manual";
    default:
      return undefined;
  }
}

export function ApplicationDetailsPage() {
  const { applicationId } = useParams();
  const { user } = useSession();
  const query = useApplication(applicationId);
  const application = query.data;
  const [wasProcessing, setWasProcessing] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [wasWaiting, setWasWaiting] = useState(false);
  const isWaiting = application ? isProcessing(application) : false;

  if (isWaiting !== wasWaiting) {
    setWasWaiting(isWaiting);

    if (wasWaiting && !isWaiting) {
      setWasProcessing(true);
      setAcknowledged(false);
    }
  }

  if (!user) {
    return null;
  }

  if (query.isPending) {
    return <PageLoader label={DETAILS_COPY.loading} />;
  }

  if (query.error instanceof ApiError && query.error.status === NOT_FOUND) {
    return (
      <Page>
        <Muted>{DETAILS_COPY.notFound}</Muted>
        <div>
          <ActionLink to={CABINET_PATHS.applications} variant="secondary">
            {DETAILS_COPY.toApplications}
          </ActionLink>
        </div>
      </Page>
    );
  }

  if (!application) {
    return (
      <Page>
        <Muted>{DETAILS_COPY.loadError}</Muted>
        <div>
          <ActionButton variant="secondary" onClick={() => void query.refetch()}>
            {DETAILS_COPY.retry}
          </ActionButton>
        </div>
      </Page>
    );
  }

  if (application.status === "DRAFT") {
    return <Navigate replace to={CABINET_PATHS.editApplication(application.id)} />;
  }

  const refresh = () => void query.refetch();
  const technicalFailure =
    application.processing.status === "FAILED" || (query.isError && isProcessing(application));

  if (technicalFailure) {
    return (
      <FailureView application={application} onRefresh={refresh} isRefreshing={query.isFetching} />
    );
  }

  if (isProcessing(application)) {
    return <ProcessingView application={application} onOpenResult={() => undefined} />;
  }

  const ready = toReadyKind(application);

  if (wasProcessing && !acknowledged && ready) {
    return (
      <ProcessingView
        application={application}
        ready={ready}
        onOpenResult={() => setAcknowledged(true)}
      />
    );
  }

  const view = renderView(application, user, refresh);

  return (
    view && (
      <Stacked>
        <NextStepCard step={describeNextStep(application)} />
        {view}
        <DocumentsCard>
          <DocumentsTitle>{DOSSIER_COPY.title}</DocumentsTitle>
          <DossierDocuments
            applicationId={application.id}
            canUpload={
              user.canPrepare &&
              ["WAITING_FOR_CLIENT", "MANUAL_REVIEW"].includes(application.status)
            }
          />
        </DocumentsCard>
        <ApplicationChat applicationId={application.id} perspective="client" />
      </Stacked>
    )
  );
}

function renderView(application: ICreditApplication, user: ISessionUser, refresh: () => void) {
  switch (application.status) {
    case "MANUAL_REVIEW":
      return <ReviewView application={application} />;
    case "WAITING_FOR_CLIENT":
      return <InformationView application={application} user={user} />;
    case "REJECTED":
      return <RejectedView application={application} />;
    case "APPROVED": {
      const status = application.disbursement?.status;

      if (status === "SIGNED" || status === "DISBURSED") {
        return <IssuedView application={application} />;
      }

      return user.canSign ? (
        <SigningView application={application} />
      ) : (
        <OfferView application={application} onRefresh={refresh} />
      );
    }
    default:
      return null;
  }
}
