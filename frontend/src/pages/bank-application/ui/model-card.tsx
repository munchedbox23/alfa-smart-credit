import { type IAssessment, MODEL_THRESHOLDS, describeModel } from "@entities/staff-application";
import { WorkTag } from "@shared/ui";

import {
  ModelLegend,
  ModelMarker,
  ModelPercent,
  ModelScale,
  ModelScore,
  Muted,
  Row,
  RowText,
  RowTitle,
  Rows,
} from "./styles";

interface IProps {
  assessment: IAssessment;
}

function percentLabel(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function ModelCard(props: IProps) {
  const { assessment } = props;
  const reading = describeModel(assessment.score, assessment.recommendation);

  return (
    <Rows>
      <ModelScore>
        {reading.percent !== null && <ModelPercent>{reading.percent}%</ModelPercent>}
        <div>
          <WorkTag $tone={reading.tone} $dot>
            {reading.verdict}
          </WorkTag>
          <Muted>{assessment.scoreMeaning ?? "Результат оценки"}</Muted>
        </div>
      </ModelScore>
      {assessment.score !== null && (
        <div>
          <ModelScale aria-hidden="true">
            <span />
            <span />
            <span />
            <ModelMarker style={{ left: `${assessment.score * 100}%` }} />
          </ModelScale>
          <ModelLegend>
            <span>0%</span>
            <span>{percentLabel(MODEL_THRESHOLDS.low)}</span>
            <span>{percentLabel(MODEL_THRESHOLDS.high)}</span>
            <span>100%</span>
          </ModelLegend>
        </div>
      )}
      {assessment.score === null && assessment.missingFields.length > 0 && (
        <Row>
          <Muted>Не хватает: {assessment.missingFields.join(", ")}</Muted>
        </Row>
      )}
      {assessment.findings.map((finding) => (
        <Row key={finding}>
          <Muted>{finding}</Muted>
        </Row>
      ))}
      <Row>
        <RowText>
          <RowTitle>
            {assessment.modelId} {assessment.modelVersion}
          </RowTitle>
          <Muted>
            Подсказка сотруднику. Решение принимают правила политики и сотрудник, а не модель.
          </Muted>
          {assessment.limitations.map((limit) => (
            <Muted key={limit}>Ограничение: {limit}</Muted>
          ))}
        </RowText>
      </Row>
    </Rows>
  );
}
