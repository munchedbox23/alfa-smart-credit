import type { ICreditApplication } from "@entities/credit-application";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import {
  ButtonSlot,
  Buttons,
  Page,
  ResultBody,
  ResultCard,
  ResultLines,
  ResultTitle,
} from "./styles";

interface IProps {
  application: ICreditApplication;
}

const CHECK_WIDTH = 342;
const BACK_WIDTH = 330;

function splitExplanation(text: string) {
  const [head, ...rest] = text.split("\n").filter(Boolean);

  return rest.length > 0 ? { head, lines: rest } : { head: undefined, lines: [head] };
}

export function RejectedView(props: IProps) {
  const { application } = props;
  const { rejected } = DETAILS_COPY;
  const { head, lines } = splitExplanation(application.decision?.clientExplanation ?? "");

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${rejected.eyebrowSuffix}`}
        title={rejected.title}
        description={rejected.description}
      />
      <ResultCard $tone="peach">
        <span aria-hidden="true" />
        <ResultBody>
          <ResultTitle>{head ?? rejected.fallbackTitle}</ResultTitle>
          <ResultLines>
            {lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </ResultLines>
          <Buttons>
            <ButtonSlot $width={CHECK_WIDTH}>
              <ActionLink to={CABINET_PATHS.company} block>
                {rejected.checkCompany}
              </ActionLink>
            </ButtonSlot>
            <ButtonSlot $width={BACK_WIDTH}>
              <ActionLink to={CABINET_PATHS.offers} variant="secondary" block>
                {rejected.newApplication}
              </ActionLink>
            </ButtonSlot>
            <ButtonSlot $width={BACK_WIDTH}>
              <ActionLink to={CABINET_PATHS.applications} variant="secondary" block>
                {DETAILS_COPY.toApplications}
              </ActionLink>
            </ButtonSlot>
          </Buttons>
        </ResultBody>
      </ResultCard>
    </Page>
  );
}
