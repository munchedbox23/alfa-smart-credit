import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, AssistantBand, PageHeading } from "@shared/ui";
import { Faq } from "@widgets/faq";

import { HELP_COPY, HELP_ITEMS } from "../constants";
import { Page } from "./styles";

export function CabinetHelpPage() {
  return (
    <Page>
      <PageHeading
        eyebrow={HELP_COPY.eyebrow}
        title={HELP_COPY.title}
        description={HELP_COPY.description}
      />
      <Faq items={HELP_ITEMS} />
      <AssistantBand
        title={HELP_COPY.assistantTitle}
        description={HELP_COPY.assistantDescription}
        action={
          <ActionLink to={CABINET_PATHS.assistant} block>
            {HELP_COPY.assistantAction}
          </ActionLink>
        }
      />
    </Page>
  );
}
