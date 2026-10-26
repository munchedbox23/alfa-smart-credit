import type { ICreditApplication } from "@entities/credit-application";
import { GeneratedFiles } from "@features/application-files";
import { UiIcon } from "@shared/assets";
import { formatDayMonthTime, formatLongDate, formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import {
  ButtonSlot,
  DocumentsCard,
  DocumentsTitle,
  MilestoneItem,
  MilestoneList,
  Milestones,
  Muted,
  Page,
  PaymentAmount,
  PaymentCard,
  PaymentHead,
  PaymentLabel,
  ResultAmount,
  ResultBody,
  ResultCard,
  ResultIcon,
  ResultLead,
  ResultNote,
  ResultSmall,
  ScheduleTable,
  ScheduleWrap,
} from "./styles";

interface IProps {
  application: ICreditApplication;
}

const ICON_SIZE = 28;
const CHECK_SIZE = 20;
const BACK_WIDTH = 290;

export function IssuedView(props: IProps) {
  const { application } = props;
  const { issued } = DETAILS_COPY;
  const disbursement = application.disbursement;
  const isDone = disbursement?.status === "DISBURSED";
  const signedAt = disbursement?.signedAt;
  const schedule = disbursement?.schedule;

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${isDone ? issued.eyebrowSuffix : "подписана"}`}
        title={isDone ? issued.title : issued.waitingTitle}
        description={isDone ? issued.description : issued.waitingDescription}
      />
      <ResultCard $tone="mint">
        <ResultIcon>
          <UiIcon name="check" size={ICON_SIZE} />
        </ResultIcon>
        <ResultBody>
          <ResultAmount>{formatRubles(disbursement?.terms.amount ?? 0)}</ResultAmount>
          <ResultLead>{issued.accountPrefix}</ResultLead>
          <ResultSmall>
            {disbursement?.signedBy && signedAt && (
              <span>
                {issued.contractPrefix} {disbursement.signedBy.fullName} ·{" "}
                {formatDayMonthTime(signedAt)}
              </span>
            )}
            <span>{issued.history}</span>
          </ResultSmall>
          {isDone && <ResultNote>{issued.disclaimer}</ResultNote>}
        </ResultBody>
      </ResultCard>
      {schedule && (
        <PaymentCard>
          <PaymentHead>
            <PaymentLabel>
              {issued.nextPayment} ·{" "}
              {issued.nextPaymentNote(formatLongDate(schedule.nextPaymentDate))}
            </PaymentLabel>
            <PaymentAmount>{formatRubles(schedule.monthlyPayment)}</PaymentAmount>
            <Muted>{issued.totals(schedule.months, formatRubles(schedule.overpayment))}</Muted>
          </PaymentHead>
          <ScheduleWrap>
            <ScheduleTable aria-label={issued.scheduleTitle}>
              <thead>
                <tr>
                  <th>{issued.scheduleColumns.date}</th>
                  <th>{issued.scheduleColumns.payment}</th>
                  <th>{issued.scheduleColumns.interest}</th>
                  <th>{issued.scheduleColumns.balance}</th>
                </tr>
              </thead>
              <tbody>
                {schedule.rows.map((row) => (
                  <tr key={row.number}>
                    <td>{formatLongDate(row.date)}</td>
                    <td>{formatRubles(row.payment)}</td>
                    <td>{formatRubles(row.interest)}</td>
                    <td>{formatRubles(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </ScheduleTable>
          </ScheduleWrap>
          {schedule.months > schedule.rows.length && (
            <Muted>{issued.scheduleMore(schedule.months - schedule.rows.length)}</Muted>
          )}
        </PaymentCard>
      )}
      <Milestones>
        <MilestoneList aria-label="Этапы заявки">
          {issued.steps.map((step, index) => (
            <MilestoneItem key={step}>
              <span aria-hidden="true">
                {isDone || index < issued.steps.length - 1 ? (
                  <UiIcon name="check" size={CHECK_SIZE} />
                ) : (
                  "…"
                )}
              </span>
              {step}
            </MilestoneItem>
          ))}
        </MilestoneList>
      </Milestones>
      {isDone && (
        <DocumentsCard>
          <DocumentsTitle>{issued.documents}</DocumentsTitle>
          <GeneratedFiles applicationId={application.id} />
        </DocumentsCard>
      )}
      <ButtonSlot $width={BACK_WIDTH}>
        <ActionLink to={CABINET_PATHS.applications} variant="secondary" block>
          {DETAILS_COPY.toApplications}
        </ActionLink>
      </ButtonSlot>
    </Page>
  );
}
