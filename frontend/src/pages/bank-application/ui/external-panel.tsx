import type { ExternalStatus, IStaffCase } from "@entities/staff-application";
import { WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { Muted, Row, RowText, RowTitle, Rows } from "./styles";

interface IProps {
  item: IStaffCase;
}

const STATUS: Record<
  ExternalStatus,
  { title: string; tone: "green" | "amber" | "red" | "neutral" }
> = {
  OK: { title: "Без замечаний", tone: "green" },
  WARN: { title: "Есть замечание", tone: "amber" },
  ALERT: { title: "Стоп-сигнал", tone: "red" },
  UNAVAILABLE: { title: "Нет ответа", tone: "neutral" },
};

export function ExternalPanel(props: IProps) {
  const { item } = props;

  if (item.externalChecks.length === 0) {
    return null;
  }

  return (
    <WorkCard>
      <WorkHeading
        title="Внешние источники"
        note="Смоделированные ЕГРЮЛ/ЕГРИП, «Прозрачный бизнес» и БКИ"
      />
      <Rows aria-label="Проверки по внешним источникам">
        {item.externalChecks.map((check) => {
          const status = STATUS[check.status];

          return (
            <Row key={check.source}>
              <RowText>
                <RowTitle>{check.title}</RowTitle>
                <Muted>{check.summary}</Muted>
                {check.facts.map((fact) => (
                  <Muted key={fact.label}>
                    {fact.label}: {fact.value}
                  </Muted>
                ))}
              </RowText>
              <WorkTag $tone={status.tone} $dot>
                {status.title}
              </WorkTag>
            </Row>
          );
        })}
      </Rows>
      <Muted>
        Источники смоделированы: данные выводятся из профиля компании и не получены из реальных
        реестров.
      </Muted>
    </WorkCard>
  );
}
