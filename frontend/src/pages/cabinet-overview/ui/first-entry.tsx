import type { IPersonalOffers } from "@entities/credit-product";
import type { ISessionUser } from "@entities/session";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { OVERVIEW_COPY } from "../constants";
import { AssistantAside } from "./assistant-aside";
import { FeaturedCard } from "./featured-card";
import { SecondaryCard } from "./secondary-card";
import {
  CardTitle,
  Columns,
  ContextCard,
  Footnote,
  LinkRow,
  Muted,
  Page,
  SecondaryGrid,
  Stack,
} from "./styles";

interface IProps {
  user: ISessionUser;
  offers: IPersonalOffers;
}

function describeDuties(user: ISessionUser) {
  return user.canSign
    ? "вы можете принимать условия и подписывать документы"
    : "вы можете подготовить и подать заявку";
}

export function FirstEntry(props: IProps) {
  const { user, offers } = props;
  const [featured, ...others] = offers.recommendations;
  const { personalization, empty } = OVERVIEW_COPY;
  const firstName = user.fullName.split(" ")[0];
  const period = user.company?.financials?.period;

  return (
    <Page>
      <PageHeading
        eyebrow={personalization.eyebrow}
        title={personalization.title}
        description={`Для ${user.companyName} · ${firstName}, ${describeDuties(user)}.`}
      />
      <Columns>
        <Stack>
          {period && (
            <ContextCard>
              <CardTitle>{personalization.contextTitle}</CardTitle>
              <Muted>Поступления и подтверждённые финансы · {period}</Muted>
            </ContextCard>
          )}
          {featured ? (
            <>
              <FeaturedCard recommendation={featured} taskTitle={offers.task?.shortTitle} />
              {others.length > 0 && (
                <SecondaryGrid>
                  {others.slice(0, 2).map((recommendation) => (
                    <SecondaryCard
                      key={recommendation.product.id}
                      recommendation={recommendation}
                    />
                  ))}
                </SecondaryGrid>
              )}
              <LinkRow>
                <ActionLink variant="link" to={CABINET_PATHS.offers}>
                  {personalization.compare}
                </ActionLink>
              </LinkRow>
            </>
          ) : (
            <ContextCard>
              <CardTitle>{empty.title}</CardTitle>
              <Muted>{empty.description}</Muted>
              <ActionLink variant="link" to={CABINET_PATHS.offers}>
                {empty.action}
              </ActionLink>
            </ContextCard>
          )}
          <Footnote>{personalization.disclaimer}</Footnote>
        </Stack>
        <Stack>
          <AssistantAside />
        </Stack>
      </Columns>
    </Page>
  );
}
