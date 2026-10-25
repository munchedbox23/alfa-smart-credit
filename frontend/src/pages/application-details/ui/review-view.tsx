import type { ICreditApplication } from "@entities/credit-application";
import { UiIcon } from "@shared/assets";
import { formatMonths, formatRubles, formatTime } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import {
  ButtonSlot,
  Columns,
  Marker,
  Page,
  SideCard,
  SideText,
  SideTitle,
  Stack,
  Timeline,
  TimelineCaption,
  TimelineCard,
  TimelineItem,
  TimelineText,
  TimelineTitle,
} from "./styles";

interface IProps {
  application: ICreditApplication;
}

const BACK_WIDTH = 272;
const CHECK_SIZE = 16;
const CURRENT_STEP = 2;

function describe(application: ICreditApplication) {
  const { requestedAmount, requestedTermMonths } = application.form;

  return requestedAmount === undefined || requestedTermMonths === undefined
    ? ""
    : ` · ${formatRubles(requestedAmount)} / ${formatMonths(requestedTermMonths)}`;
}

export function ReviewView(props: IProps) {
  const { application } = props;
  const { review } = DETAILS_COPY;

  const captions = [
    application.submittedAt
      ? `${review.steps[0].caption} · ${formatTime(application.submittedAt)}`
      : review.steps[0].caption,
    review.steps[1].caption,
    `${review.steps[2].caption} ${formatTime(application.statusChangedAt)}`,
    review.steps[3].caption,
  ];

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number}${describe(application)}`}
        title={review.title}
        description={review.description}
      />
      <Columns>
        <Stack>
          <TimelineCard>
            <Timeline aria-label="Ход рассмотрения">
              {review.steps.map((step, index) => {
                const state =
                  index < CURRENT_STEP ? "done" : index === CURRENT_STEP ? "current" : "upcoming";

                return (
                  <TimelineItem
                    key={step.title}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    <Marker $state={state}>
                      {state === "done" ? <UiIcon name="check" size={CHECK_SIZE} /> : index + 1}
                    </Marker>
                    <TimelineText>
                      <TimelineTitle>{step.title}</TimelineTitle>
                      <TimelineCaption>{captions[index]}</TimelineCaption>
                    </TimelineText>
                  </TimelineItem>
                );
              })}
            </Timeline>
          </TimelineCard>
          <ButtonSlot $width={BACK_WIDTH}>
            <ActionLink to={CABINET_PATHS.applications} variant="secondary" block>
              {DETAILS_COPY.toApplications}
            </ActionLink>
          </ButtonSlot>
        </Stack>
        <SideCard $tone="mint">
          <SideTitle>{review.sideTitle}</SideTitle>
          <SideText>
            {review.sideLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </SideText>
        </SideCard>
      </Columns>
    </Page>
  );
}
