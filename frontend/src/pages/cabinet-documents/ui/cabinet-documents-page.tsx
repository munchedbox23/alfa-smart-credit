import { useApplications } from "@entities/credit-application";
import { useSession } from "@entities/session";
import { CABINET_PATHS, PRIVACY_PATH } from "@shared/routes";
import { ActionLink, PageHeading, PageLoader } from "@shared/ui";

import { DOCUMENTS_COPY } from "../constants";
import { ApplicationDocuments } from "./application-documents";
import { Empty, Group, GroupTitle, Hint, Page, Row, RowText } from "./styles";

export function CabinetDocumentsPage() {
  const { user } = useSession();
  const applications = useApplications();

  if (applications.isPending) {
    return <PageLoader label="Загружаем документы…" />;
  }

  const approved = (applications.data ?? []).filter((item) => item.status === "APPROVED");

  return (
    <Page>
      <PageHeading
        eyebrow={DOCUMENTS_COPY.eyebrow}
        title={DOCUMENTS_COPY.title}
        description={DOCUMENTS_COPY.description}
      />
      {approved.length === 0 ? (
        <Empty>
          <GroupTitle>{DOCUMENTS_COPY.emptyTitle}</GroupTitle>
          <Hint>{DOCUMENTS_COPY.emptyText}</Hint>
          <ActionLink to={CABINET_PATHS.applications}>{DOCUMENTS_COPY.emptyAction}</ActionLink>
        </Empty>
      ) : (
        approved.map((item) => (
          <ApplicationDocuments key={item.id} item={item} companyName={user?.companyName} />
        ))
      )}
      <Group>
        <GroupTitle>{DOCUMENTS_COPY.generalTitle}</GroupTitle>
        <Row>
          <RowText>
            {DOCUMENTS_COPY.privacy}
            <Hint>{DOCUMENTS_COPY.privacyHint}</Hint>
          </RowText>
          <ActionLink variant="link" to={PRIVACY_PATH} target="_blank" rel="noreferrer">
            {DOCUMENTS_COPY.open} →
          </ActionLink>
        </Row>
      </Group>
    </Page>
  );
}
