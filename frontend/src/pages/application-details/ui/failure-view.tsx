import type { ICreditApplication } from "@entities/credit-application";
import { PROCESSING_STAGE_COPY } from "@entities/credit-application";
import { formatTime } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, PageHeading } from "@shared/ui";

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
  onRefresh: () => void;
  isRefreshing: boolean;
}

const REFRESH_WIDTH = 342;
const BACK_WIDTH = 290;

export function FailureView(props: IProps) {
  const { application, onRefresh, isRefreshing } = props;
  const { failure } = DETAILS_COPY;
  const stage = application.processing.stage
    ? PROCESSING_STAGE_COPY[application.processing.stage].tag.toLowerCase()
    : undefined;

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${failure.eyebrowSuffix}`}
        title={failure.title}
        description={failure.description}
      />
      <ResultCard $tone="sand">
        <span aria-hidden="true" />
        <ResultBody>
          <ResultTitle>{failure.saved}</ResultTitle>
          <ResultLines>
            <p>
              {failure.lastStage} {stage ?? "приём заявки"} · {formatTime(application.updatedAt)}
            </p>
            <p>{failure.keepState}</p>
          </ResultLines>
          <Buttons>
            <ButtonSlot $width={REFRESH_WIDTH}>
              <ActionButton block loading={isRefreshing} onClick={onRefresh}>
                {failure.refresh}
              </ActionButton>
            </ButtonSlot>
            <ButtonSlot $width={BACK_WIDTH}>
              <ActionLink to={CABINET_PATHS.overview} variant="secondary" block>
                {failure.toOverview}
              </ActionLink>
            </ButtonSlot>
          </Buttons>
        </ResultBody>
      </ResultCard>
    </Page>
  );
}
