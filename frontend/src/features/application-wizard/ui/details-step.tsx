import { AccessCard, CompanyDetails, FinancialPicture, type ISessionUser } from "@entities/session";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, PageHeading, Stepper } from "@shared/ui";

import { STEPPER_LABELS, WIZARD_COPY } from "../constants";
import {
  ActionSlot,
  Actions,
  Aside,
  CardTitle,
  Columns,
  InfoCard,
  InfoLines,
  Main,
  Page,
} from "./styles";

interface IProps {
  user: ISessionUser;
  onBack: () => void;
  onNext: () => void;
}

const BACK_WIDTH = 272;
const NEXT_WIDTH = 284;
const FINANCE_QUESTION = "?ask=finance";

export function DetailsStep(props: IProps) {
  const { user, onBack, onNext } = props;
  const { details } = WIZARD_COPY;
  const company = user.company;

  return (
    <Page>
      <PageHeading
        eyebrow={details.eyebrow}
        title={details.title}
        description={details.description}
      />
      <Stepper steps={STEPPER_LABELS} current={1} label="Шаги заявки" />
      <Columns>
        <Main>
          {company && <CompanyDetails company={company} />}
          {company?.financials && (
            <FinancialPicture
              financials={company.financials}
              changeAction={
                <div>
                  <ActionLink
                    variant="link"
                    to={`${CABINET_PATHS.assistant}${FINANCE_QUESTION}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Изменилось финансовое положение?
                  </ActionLink>
                </div>
              }
            />
          )}
          <Actions>
            <ActionSlot $width={BACK_WIDTH}>
              <ActionButton variant="secondary" block onClick={onBack}>
                {details.back}
              </ActionButton>
            </ActionSlot>
            <ActionSlot $width={NEXT_WIDTH}>
              <ActionButton block onClick={onNext}>
                {details.next}
              </ActionButton>
            </ActionSlot>
          </Actions>
        </Main>
        <Aside>
          <AccessCard user={user} />
          <InfoCard>
            <CardTitle as="h2">{details.missingTitle}</CardTitle>
            <InfoLines>
              {details.missingLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </InfoLines>
          </InfoCard>
        </Aside>
      </Columns>
    </Page>
  );
}
