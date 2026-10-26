import {
  DEFAULT_PROCESSING_STAGE,
  type ICreditApplication,
  PROCESSING_STAGE_COPY,
} from "@entities/credit-application";
import { AlfaJourneyGame } from "@features/alfa-journey-game";
import { useElapsedSeconds } from "@shared/hooks";
import { formatClock } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, AssistantMark, Chip, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import { useGameVisibility } from "../model";
import {
  ButtonSlot,
  Buttons,
  Footnote,
  HiddenCard,
  HiddenHead,
  HiddenText,
  HiddenTitle,
  InlineAssistant,
  Page,
  ResultAction,
  ResultBadge,
  ResultBanner,
  ResultText,
  StatusCard,
  StatusText,
  StatusTitle,
  Timer,
  TimerLabel,
  TimerValue,
} from "./styles";

export type ReadyKind = "approved" | "rejected" | "information" | "manual";

interface IProps {
  application: ICreditApplication;
  ready?: ReadyKind;
  onOpenResult: () => void;
}

const MARK_SIZE = 36;
const SMALL_MARK_SIZE = 28;
const BACK_TO_GAME_WIDTH = 320;
const ASK_WIDTH = 330;

export function ProcessingView(props: IProps) {
  const { application, ready, onOpenResult } = props;
  const { processing, resultReady } = DETAILS_COPY;
  const visibility = useGameVisibility(application.id);
  const elapsed = useElapsedSeconds(application.submittedAt);
  const stage = PROCESSING_STAGE_COPY[application.processing.stage ?? DEFAULT_PROCESSING_STAGE];

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${ready ? "результат готов" : processing.eyebrowSuffix}`}
        title={ready ? resultReady.titles[ready] : processing.title}
        description={processing.description}
      />
      {ready ? (
        <ResultBanner>
          <ResultText>
            <ResultBadge>{resultReady.badge}</ResultBadge>
            <StatusTitle>{resultReady[ready]}</StatusTitle>
          </ResultText>
          <ResultAction>
            <ActionButton block onClick={onOpenResult}>
              {resultReady.open[ready]}
            </ActionButton>
          </ResultAction>
        </ResultBanner>
      ) : (
        <StatusCard>
          <StatusText>
            <Chip tone="warning">{stage.tag}</Chip>
            <StatusTitle>{stage.title}</StatusTitle>
          </StatusText>
          <Timer>
            <TimerLabel>{processing.elapsed}</TimerLabel>
            <TimerValue>{formatClock(elapsed)}</TimerValue>
          </Timer>
        </StatusCard>
      )}
      {visibility.isHidden ? (
        <HiddenCard>
          <HiddenHead>
            <AssistantMark size={MARK_SIZE} />
            <HiddenTitle>{processing.hiddenTitle}</HiddenTitle>
          </HiddenHead>
          <HiddenText>
            {processing.hiddenText.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HiddenText>
          <Buttons>
            <ButtonSlot $width={BACK_TO_GAME_WIDTH}>
              <ActionButton variant="secondary" block onClick={visibility.show}>
                {processing.backToGame}
              </ActionButton>
            </ButtonSlot>
            <ButtonSlot $width={ASK_WIDTH}>
              <ActionLink to={CABINET_PATHS.assistant} block>
                {processing.askAssistant}
              </ActionLink>
            </ButtonSlot>
          </Buttons>
        </HiddenCard>
      ) : (
        <AlfaJourneyGame applicationId={application.id} onHide={visibility.hide} />
      )}
      <InlineAssistant>
        <span>
          <AssistantMark size={SMALL_MARK_SIZE} />
          {processing.assistant}
        </span>
        <ActionLink variant="link" to={CABINET_PATHS.assistant}>
          {processing.assistantAction}
        </ActionLink>
      </InlineAssistant>
      <Footnote>{processing.gameNote}</Footnote>
    </Page>
  );
}
