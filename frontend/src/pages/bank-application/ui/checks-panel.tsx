import { CHECK_TITLES, type IStaffCase, STAGE_TITLES } from "@entities/staff-application";
import { formatDuration } from "@shared/lib";
import { WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { ModelCard } from "./model-card";
import { Muted, Row, RowText, RowTitle, Rows } from "./styles";

interface IProps {
  item: IStaffCase;
}

const RESULT = {
  PASS: { title: "Пройдена", tone: "green" },
  FAIL: { title: "Не пройдена", tone: "red" },
  UNKNOWN: { title: "Нет данных", tone: "amber" },
} as const;

const STAGE_STATUS: Record<string, { title: string; tone: "green" | "red" | "blue" | "neutral" }> =
  {
    SUCCEEDED: { title: "Готово", tone: "green" },
    FAILED: { title: "Ошибка", tone: "red" },
    RUNNING: { title: "Идёт", tone: "blue" },
    PENDING: { title: "В очереди", tone: "neutral" },
    SKIPPED: { title: "Пропущено", tone: "neutral" },
  };

export function ChecksPanel(props: IProps) {
  const { item } = props;
  const current = item.checks.filter((check) => check.current);
  const assessment = [...item.assessments].reverse().find((entry) => entry.current);

  return (
    <WorkCard>
      <WorkHeading
        title="Проверки и оценка"
        note={item.policyVersion ? `Правила ${item.policyVersion}` : undefined}
      />
      {current.length === 0 ? (
        <Muted>Проверки ещё не выполнялись.</Muted>
      ) : (
        <Rows aria-label="Результаты проверок">
          {current.map((check) => {
            const result = RESULT[check.result];

            return (
              <Row key={check.code}>
                <RowText>
                  <RowTitle>{CHECK_TITLES[check.code] ?? check.code}</RowTitle>
                  <Muted>
                    {check.summary}
                    {check.required ? " · обязательная для одобрения" : ""}
                  </Muted>
                </RowText>
                <WorkTag $tone={result.tone} $dot>
                  {result.title}
                </WorkTag>
              </Row>
            );
          })}
        </Rows>
      )}
      <WorkHeading title="Оценка модели" />
      {!assessment ? (
        <Muted>Оценка ещё не проводилась.</Muted>
      ) : assessment.outcome === "SKIPPED" || assessment.mode === "RULES_ONLY" ? (
        <Muted>
          Режим «только правила»: модель не вызывается, решение основано на правилах политики.
        </Muted>
      ) : assessment.outcome === "ERROR" ? (
        <Muted>Оценка недоступна: {assessment.skipReason ?? "сервис не ответил"}.</Muted>
      ) : (
        <ModelCard assessment={assessment} />
      )}
      <WorkHeading title="Этапы обработки" />
      {item.stages.length === 0 ? (
        <Muted>Этапы появятся после отправки заявки.</Muted>
      ) : (
        <Rows aria-label="Этапы обработки">
          {item.stages.map((stage) => {
            const status = STAGE_STATUS[stage.status] ?? STAGE_STATUS.PENDING;

            return (
              <Row key={`${stage.stage}-${stage.attempt}`}>
                <RowText>
                  <RowTitle>
                    {STAGE_TITLES[stage.stage] ?? stage.stage}
                    {stage.attempt > 1 ? ` · попытка ${stage.attempt}` : ""}
                  </RowTitle>
                  <Muted>
                    {stage.summary ?? ""}
                    {stage.durationMs !== undefined
                      ? `${stage.summary ? " · " : ""}${formatDuration(stage.durationMs / 60_000)}`
                      : ""}
                  </Muted>
                </RowText>
                <WorkTag $tone={status.tone}>{status.title}</WorkTag>
              </Row>
            );
          })}
        </Rows>
      )}
    </WorkCard>
  );
}
