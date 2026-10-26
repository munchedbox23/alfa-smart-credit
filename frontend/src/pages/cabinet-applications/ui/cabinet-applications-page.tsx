import { useApplications } from "@entities/credit-application";
import { useSession } from "@entities/session";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, PageHeading, PageLoader } from "@shared/ui";
import { ApplicationList } from "@widgets/application-list";

import { APPLICATIONS_COPY } from "../constants";
import { Empty, EmptyText, EmptyTitle, Page } from "./styles";

export function CabinetApplicationsPage() {
  const { user } = useSession();
  const applications = useApplications();

  if (applications.isPending) {
    return <PageLoader label="Загружаем заявки…" />;
  }

  return (
    <Page>
      <PageHeading
        eyebrow={APPLICATIONS_COPY.eyebrow}
        title={APPLICATIONS_COPY.title}
        description={APPLICATIONS_COPY.description}
      />
      {applications.isError ? (
        <Empty>
          <EmptyText>{APPLICATIONS_COPY.error}</EmptyText>
          <ActionButton variant="secondary" onClick={() => void applications.refetch()}>
            {APPLICATIONS_COPY.retry}
          </ActionButton>
        </Empty>
      ) : applications.data.length === 0 ? (
        <Empty>
          <EmptyTitle>{APPLICATIONS_COPY.emptyTitle}</EmptyTitle>
          <EmptyText>{APPLICATIONS_COPY.emptyDescription}</EmptyText>
          <ActionLink to={CABINET_PATHS.offers}>{APPLICATIONS_COPY.emptyAction}</ActionLink>
        </Empty>
      ) : (
        <ApplicationList items={applications.data} canSign={user?.canSign ?? false} />
      )}
    </Page>
  );
}
