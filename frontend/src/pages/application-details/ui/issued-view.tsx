import type { ICreditApplication } from "@entities/credit-application";
import { UiIcon } from "@shared/assets";
import { formatDayMonthTime, formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import {
  ButtonSlot,
  MilestoneItem,
  MilestoneList,
  Milestones,
  Page,
  ResultAmount,
  ResultBody,
  ResultCard,
  ResultIcon,
  ResultLead,
  ResultNote,
  ResultSmall,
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
      <ButtonSlot $width={BACK_WIDTH}>
        <ActionLink to={CABINET_PATHS.applications} variant="secondary" block>
          {DETAILS_COPY.toApplications}
        </ActionLink>
      </ButtonSlot>
    </Page>
  );
}
