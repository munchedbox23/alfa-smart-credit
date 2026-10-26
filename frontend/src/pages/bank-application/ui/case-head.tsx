import { type IStaffCase, rowTone, useClaim, useRetryStage } from "@entities/staff-application";
import { UiIcon } from "@shared/assets";
import { formatDuration, formatMonths, formatRubles } from "@shared/lib";
import { WorkButton, WorkTag } from "@shared/ui";

import { CASE_COPY } from "../constants";
import { buildPipeline } from "../lib";
import {
  Eyebrow,
  Head,
  HeadSide,
  HeadText,
  HeadTop,
  Notice,
  Step,
  StepCaption,
  StepDot,
  StepTitle,
  Steps,
  Summary,
  SummaryStrong,
  Title,
} from "./styles";

interface IProps {
  item: IStaffCase;
  now: number;
  userId: string;
  assigneeName?: string;
}

const STEP_ICON_SIZE = 16;

function groupOf(item: IStaffCase) {
  switch (item.status) {
    case "MANUAL_REVIEW":
      return "review" as const;
    case "WAITING_FOR_CLIENT":
      return "client" as const;
    case "REJECTED":
      return "done" as const;
    case "APPROVED":
      return item.disbursement?.status === "DISBURSED" ? ("done" as const) : ("client" as const);
    default:
      return "system" as const;
  }
}

function statusText(item: IStaffCase) {
  switch (item.status) {
    case "SUBMITTED":
    case "AUTO_REVIEW":
      return "Автопроверка";
    case "MANUAL_REVIEW":
      return "Рассмотрение";
    case "WAITING_FOR_CLIENT":
      return "Ждём клиента";
    case "REJECTED":
      return "Отказ";
    default:
      return item.disbursement?.status === "DISBURSED" ? "Выдано" : "Одобрено";
  }
}

function StepMark(props: { state: string; index: number }) {
  const { state, index } = props;

  if (state === "done") {
    return <UiIcon name="check" size={STEP_ICON_SIZE} />;
  }
  if (state === "failed") {
    return <UiIcon name="close" size={STEP_ICON_SIZE} />;
  }

  return <span>{index + 1}</span>;
}

export function CaseHead(props: IProps) {
  const { item, now, userId, assigneeName } = props;
  const claim = useClaim(item.id);
  const retry = useRetryStage(item.id);
  const steps = buildPipeline(item);
  const minutes = Math.max(0, (now - new Date(item.statusChangedAt).getTime()) / 60_000);
  const mine = item.assignedManagerId === userId;
  const amount = item.form.requested_amount;
  const term = item.form.requested_term_months;
  const tone = rowTone({ status: item.status, group: groupOf(item), stage: "" });

  return (
    <Head>
      <HeadTop>
        <HeadText>
          <Eyebrow>
            <span>Заявка № {item.number}</span>
            <span>ИНН {item.company.inn}</span>
            <span>{item.productName}</span>
          </Eyebrow>
          <Title>{item.company.name}</Title>
          <Summary>
            {amount !== undefined && (
              <SummaryStrong>{formatRubles(Number(amount) / 100)}</SummaryStrong>
            )}
            {typeof term === "number" && <span>{formatMonths(term)}</span>}
            <span>в статусе {formatDuration(minutes)}</span>
          </Summary>
        </HeadText>
        <HeadSide>
          <WorkTag $tone={tone} $dot>
            {statusText(item)}
          </WorkTag>
          {item.assignedManagerId ? (
            <WorkTag $tone={mine ? "violet" : "neutral"}>
              {mine ? CASE_COPY.assignedToYou : CASE_COPY.assignedTo(assigneeName ?? "коллега")}
            </WorkTag>
          ) : (
            item.actions.includes("claim") && (
              <WorkButton
                $kind="ink"
                aria-busy={claim.isPending}
                disabled={claim.isPending}
                onClick={() => claim.mutate(item.version)}
              >
                {claim.isPending ? CASE_COPY.claiming : CASE_COPY.claim}
              </WorkButton>
            )
          )}
        </HeadSide>
      </HeadTop>
      {item.actions.includes("retry") && (
        <Notice $tone="red" role="alert">
          {CASE_COPY.technical}
          <WorkButton
            $kind="danger"
            aria-busy={retry.isPending}
            disabled={retry.isPending}
            onClick={() => retry.mutate()}
          >
            {retry.isPending ? CASE_COPY.retrying : CASE_COPY.retryStage}
          </WorkButton>
        </Notice>
      )}
      <Steps aria-label="Путь заявки">
        {steps.map((step, index) => (
          <Step
            key={step.key}
            $state={step.state}
            aria-current={step.state === "current" ? "step" : undefined}
          >
            <StepDot $state={step.state}>
              <StepMark state={step.state} index={index} />
            </StepDot>
            <StepTitle $state={step.state}>{step.title}</StepTitle>
            <StepCaption>{step.caption}</StepCaption>
          </Step>
        ))}
      </Steps>
    </Head>
  );
}
