import type { ICreditApplication } from "@entities/credit-application";
import { HandOffPanel, TermsComparison } from "@features/offer-confirmation";
import { UiIcon } from "@shared/assets";
import { formatDayMonthTime, formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import {
  ButtonSlot,
  Buttons,
  Columns,
  Footnote,
  Muted,
  Page,
  PersonLine,
  QuestionAction,
  QuestionCard,
  QuestionIcon,
  QuestionText,
  QuestionTitle,
  ResultBody,
  ResultCard,
  ResultIcon,
  ResultLines,
  ResultTitle,
} from "./styles";

interface IProps {
  application: ICreditApplication;
  onRefresh: () => void;
}

const ICON_SIZE = 20;
const CHECK_SIZE = 28;
const BACK_WIDTH = 290;

export function OfferView(props: IProps) {
  const { application, onRefresh } = props;
  const { offer } = DETAILS_COPY;
  const terms = application.disbursement?.terms;
  const handOff = application.disbursement?.handOff;
  const differs =
    terms?.amount !== application.form.requestedAmount ||
    terms?.termMonths !== application.form.requestedTermMonths;

  if (handOff) {
    const { handedOff } = DETAILS_COPY;

    return (
      <Page>
        <PageHeading
          eyebrow={`Заявка №${application.number} · ${handedOff.eyebrowSuffix}`}
          title={`${handedOff.titlePrefix} подписанту`}
          description={handedOff.description}
        />
        <TermsComparison application={application} />
        <ResultCard $tone="mint">
          <ResultIcon>
            <UiIcon name="check" size={CHECK_SIZE} />
          </ResultIcon>
          <ResultBody>
            <ResultTitle>
              {handOff.signer.fullName} · {handOff.signer.position.toLowerCase()} · право подписи
            </ResultTitle>
            <ResultLines>
              <p>{handedOff.task}</p>
              <p>{handedOff.keepSeeing}</p>
            </ResultLines>
            <div>
              <PersonLine>
                {handedOff.preparedBy}: {handOff.by.fullName} · {formatDayMonthTime(handOff.at)}
              </PersonLine>
              <PersonLine>{handedOff.nextAction}</PersonLine>
            </div>
          </ResultBody>
        </ResultCard>
        <Buttons>
          <ButtonSlot $width={BACK_WIDTH}>
            <ActionLink to={CABINET_PATHS.applications} variant="secondary" block>
              {DETAILS_COPY.toApplications}
            </ActionLink>
          </ButtonSlot>
          <ActionButton variant="link" onClick={onRefresh}>
            {handedOff.status}
          </ActionButton>
        </Buttons>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${offer.eyebrowSuffix}`}
        title={`${offer.titlePrefix} ${terms ? formatRubles(terms.amount) : ""}`}
        description={differs ? offer.differs : offer.same}
      />
      <Columns>
        <TermsComparison application={application} />
        <HandOffPanel application={application} />
      </Columns>
      <QuestionCard>
        <QuestionIcon>
          <UiIcon name="bell" size={ICON_SIZE} />
        </QuestionIcon>
        <QuestionText>
          <QuestionTitle>{offer.question.title}</QuestionTitle>
          <Muted>{offer.question.description}</Muted>
        </QuestionText>
        <QuestionAction>
          <ActionLink
            to={`${CABINET_PATHS.assistant}?ask=terms&application=${application.id}`}
            block
          >
            {offer.question.action}
          </ActionLink>
        </QuestionAction>
      </QuestionCard>
      <Footnote>{offer.prototype}</Footnote>
    </Page>
  );
}
