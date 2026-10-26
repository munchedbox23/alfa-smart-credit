import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Stack = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--cabinet-side-column);
  gap: var(--cabinet-column-gap);
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: center;
`;

export const ButtonSlot = styled.div<{ $width: number }>`
  width: ${({ $width }) => $width}px;
  max-width: 100%;

  @media (width <= 767px) {
    width: 100%;
  }
`;

export const Footnote = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Muted = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const StatusCard = styled(Surface)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 184px;
  gap: 24px;
  align-items: center;
  min-height: 112px;
  padding: 18px 28px 18px 24px;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
`;

export const StatusText = styled.div`
  display: grid;
  gap: 16px;
  justify-items: start;
  min-width: 0;
`;

export const StatusTitle = styled.p`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const Timer = styled.div`
  display: grid;
  gap: 6px;
`;

export const TimerLabel = styled.span`
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 13px;
  text-transform: uppercase;
`;

export const TimerValue = styled.span`
  color: var(--cabinet-text);
  font-size: 29px;
  font-weight: 700;
  line-height: 35px;
  font-variant-numeric: tabular-nums;
`;

export const ResultBanner = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 24px;
  align-items: center;
  min-height: 112px;
  padding: 18px 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-mint);

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ResultBadge = styled.span`
  color: var(--cabinet-success);
  font-size: 12px;
  line-height: 15px;
`;

export const ResultText = styled.div`
  display: grid;
  gap: 16px;
  padding-left: 12px;
`;

export const ResultAction = styled.div`
  min-width: 266px;

  @media (width <= 767px) {
    min-width: 0;
  }
`;

export const InlineAssistant = styled.section`
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  min-height: 70px;
  padding: 16px 28px 16px 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);
  color: var(--cabinet-ink);
  font-size: 15px;
  line-height: 18px;

  & > span:first-child {
    display: inline-flex;
    gap: 16px;
    align-items: center;
  }

  @media (width <= 767px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

export const HiddenCard = styled.section`
  display: grid;
  gap: 24px;
  align-content: start;
  min-height: 286px;
  padding: 32px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);

  @media (width <= 767px) {
    padding: 24px 20px;
  }
`;

export const HiddenHead = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
`;

export const HiddenTitle = styled.h2`
  color: var(--cabinet-ink);
  font-size: 25px;
  font-weight: 700;
  line-height: 30px;

  @media (width <= 767px) {
    font-size: 21px;
    line-height: 26px;
  }
`;

export const HiddenText = styled.div`
  display: grid;
  gap: 0;
  max-width: 560px;
  color: var(--cabinet-ink);
  font-size: 15px;
  line-height: 28px;
`;

export const TimelineCard = styled(Surface)`
  min-height: 520px;
  padding: 32px 24px 24px;
`;

export const Timeline = styled.ol`
  display: grid;
  gap: 60px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const TimelineItem = styled.li`
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
`;

export const Marker = styled.span<{ $state: "done" | "current" | "upcoming" }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
  ${({ $state }) =>
    $state === "current"
      ? "background: var(--cabinet-accent); color: #fff;"
      : $state === "done"
        ? "background: var(--cabinet-tone-mint); color: var(--cabinet-success);"
        : "background: var(--cabinet-bg); color: var(--cabinet-muted);"}
`;

export const TimelineText = styled.div`
  display: grid;
  gap: 16px;
  padding-top: 2px;
`;

export const TimelineTitle = styled.h3`
  color: var(--cabinet-text);
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
`;

export const TimelineCaption = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const SideCard = styled.section<{ $tone: "mint" | "peach" | "lilac" }>`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: ${({ $tone }) => `var(--cabinet-tone-${$tone})`};
`;

export const SideTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 24px;
  font-weight: 700;
  line-height: 29px;
`;

export const SideText = styled.div`
  display: grid;
  gap: 24px;
  max-width: 260px;
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 25px;
`;

export const SideList = styled.ul`
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  color: var(--cabinet-text);
  font-size: 13px;
  line-height: 20px;
  list-style: none;
`;

export const QuestionCard = styled(Surface)`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 20px;
  align-items: center;
  min-height: 108px;
  padding: 24px;

  @media (width <= 767px) {
    grid-template-columns: auto minmax(0, 1fr);

    & > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

export const QuestionIcon = styled.span`
  display: inline-flex;
  align-self: start;
  padding-top: 2px;
  color: var(--cabinet-accent);
`;

export const QuestionText = styled.div`
  display: grid;
  gap: 15px;
`;

export const QuestionTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const QuestionAction = styled.div`
  min-width: 222px;

  @media (width <= 767px) {
    min-width: 0;
  }
`;

export const ResultCard = styled.section<{ $tone: "mint" | "peach" | "sand" }>`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 24px;
  align-items: start;
  padding: 28px;
  border-radius: var(--cabinet-radius-card);
  background: ${({ $tone }) => `var(--cabinet-tone-${$tone})`};

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding: 22px 20px;
  }
`;

export const ResultIcon = styled.span`
  display: inline-flex;
  color: var(--cabinet-success);
`;

export const ResultBody = styled.div`
  display: grid;
  gap: 24px;
  justify-items: start;
  min-width: 0;
`;

export const ResultTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 24px;
  font-weight: 700;
  line-height: 29px;

  @media (width <= 767px) {
    font-size: 20px;
    line-height: 25px;
  }
`;

export const ResultAmount = styled.p`
  color: var(--cabinet-text);
  font-size: 48px;
  font-weight: 700;
  line-height: 58px;

  @media (width <= 767px) {
    font-size: 34px;
    line-height: 42px;
  }
`;

export const ResultLead = styled.p`
  color: var(--cabinet-text);
  font-size: 20px;
  line-height: 24px;
`;

export const ResultLines = styled.div`
  display: grid;
  gap: 0;
  color: var(--cabinet-muted);
  font-size: 15px;
  line-height: 28px;
`;

export const ResultSmall = styled.div`
  display: grid;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 24px;
`;

export const ResultNote = styled.p`
  color: var(--cabinet-success);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
`;

export const PersonLine = styled.p`
  color: var(--cabinet-text);
  font-size: 13px;
  line-height: 24px;
`;

export const Milestones = styled(Surface)`
  padding: 24px;
`;

export const MilestoneList = styled.ol`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (width <= 767px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const MilestoneItem = styled.li`
  display: grid;
  gap: 24px;
  margin: 0;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;

  & > span:first-child {
    color: var(--cabinet-success);
  }
`;

export const SideNote = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 20px;
`;

export const NoRight = styled(Surface)`
  padding: 24px;
  color: var(--cabinet-muted);
  font-size: 15px;
  line-height: 24px;
`;

export const Stacked = styled.div`
  display: grid;
  gap: 32px;
  min-width: 0;
`;

export const DocumentsCard = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 16px;
  padding: 24px;

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const DocumentsTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const PaymentCard = styled(Surface)`
  display: grid;
  gap: 20px;
  padding: 24px;

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const PaymentHead = styled.div`
  display: grid;
  gap: 4px;
`;

export const PaymentLabel = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const PaymentAmount = styled.p`
  color: var(--cabinet-text);
  font-size: 34px;
  font-weight: 700;
  line-height: 40px;
  font-variant-numeric: tabular-nums;
`;

export const ScheduleWrap = styled.div`
  overflow-x: auto;
`;

export const ScheduleTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;

  th {
    padding: 0 12px 8px 0;
    color: var(--cabinet-muted);
    font-size: 12px;
    font-weight: 400;
    text-align: left;
    white-space: nowrap;
  }

  td {
    padding: 10px 12px 10px 0;
    border-top: 1px solid var(--cabinet-line, rgb(0 0 0 / 8%));
    color: var(--cabinet-text);
    white-space: nowrap;
  }
`;

const NEXT_STEP_TONES = {
  wait: "var(--cabinet-tone-lilac)",
  action: "var(--cabinet-tone-peach)",
  done: "var(--cabinet-tone-mint)",
  stop: "var(--cabinet-tone-sand)",
} as const;

export const NextStep = styled.section<{ $tone: keyof typeof NEXT_STEP_TONES }>`
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px 28px;
  padding: 20px 24px;
  border-radius: var(--cabinet-radius-card);
  background: ${({ $tone }) => NEXT_STEP_TONES[$tone]};

  @media (width <= 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding: 18px 16px;
  }
`;

export const NextStepItem = styled.div`
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
`;

export const NextStepLabel = styled.p`
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 14px;
  text-transform: uppercase;
`;

export const NextStepText = styled.p<{ $strong?: boolean }>`
  color: var(--cabinet-text);
  font-size: ${({ $strong }) => ($strong ? "16px" : "14px")};
  font-weight: ${({ $strong }) => ($strong ? 700 : 400)};
  line-height: ${({ $strong }) => ($strong ? "20px" : "19px")};
`;
