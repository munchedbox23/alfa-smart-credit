import {
  type IApplicationListItem,
  needsAttention,
  useApplication,
} from "@entities/credit-application";
import type { ISessionUser } from "@entities/session";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, AssistantBand, PageHeading } from "@shared/ui";
import { ApplicationList } from "@widgets/application-list";

import { OVERVIEW_COPY } from "../constants";
import { AttentionBanner } from "./attention-banner";
import { ListHeader, Page } from "./styles";

const LATEST_APPLICATIONS = 3;
const DEFAULT_REQUEST_HINT = "Ответ сохранится в этой же заявке.";

interface IProps {
  user: ISessionUser;
  applications: readonly IApplicationListItem[];
}

interface IAttentionProps {
  item: IApplicationListItem;
  canSign: boolean;
}

function Attention(props: IAttentionProps) {
  const { item, canSign } = props;
  const isInformation = item.status === "WAITING_FOR_CLIENT";
  const { data: application } = useApplication(isInformation ? item.id : undefined);
  const { information, signature } = OVERVIEW_COPY.attention;

  if (isInformation) {
    const message = application?.infoRequest?.message;

    return (
      <AttentionBanner
        icon="bell"
        title={`${information.title} №${item.number}`}
        description={message ? `${message} ${DEFAULT_REQUEST_HINT}` : DEFAULT_REQUEST_HINT}
        action={
          <ActionLink to={CABINET_PATHS.application(item.id)} block>
            {information.action}
          </ActionLink>
        }
      />
    );
  }

  return (
    <AttentionBanner
      icon="lock"
      title={`${signature.title} №${item.number}`}
      description={canSign ? signature.description : ""}
      action={
        <ActionLink to={CABINET_PATHS.application(item.id)} block>
          {signature.action}
        </ActionLink>
      }
    />
  );
}

export function NextStep(props: IProps) {
  const { user, applications } = props;
  const { nextStep } = OVERVIEW_COPY;
  const urgent = applications.filter((item) => needsAttention(item, { canSign: user.canSign }));
  const latest = applications.slice(0, LATEST_APPLICATIONS);

  return (
    <Page>
      <PageHeading
        eyebrow={nextStep.eyebrow}
        title={nextStep.title}
        description={nextStep.description}
      />
      {urgent.map((item) => (
        <Attention key={item.id} item={item} canSign={user.canSign} />
      ))}
      <ApplicationList items={latest} canSign={user.canSign} />
      {applications.length > latest.length && (
        <ListHeader>
          <ActionLink variant="link" to={CABINET_PATHS.applications}>
            {nextStep.allApplications}
          </ActionLink>
        </ListHeader>
      )}
      <AssistantBand
        title={nextStep.assistantTitle}
        description={nextStep.assistantDescription}
        action={
          <ActionLink to={CABINET_PATHS.assistant} block>
            {nextStep.assistantAction}
          </ActionLink>
        }
      />
    </Page>
  );
}
