import { useState } from "react";

import { type IDemoStep, useDemoScenarios } from "@entities/demo-profile";
import type { UserRole } from "@shared/types";

import { Badge, BadgeRow, ScenarioNote, Scenarios, ScenariosLabel } from "./styles";

interface IProps {
  role: UserRole;
  onPick: (step: IDemoStep) => void;
}

export function DemoScenarios(props: IProps) {
  const { role, onPick } = props;
  const { data: all = [] } = useDemoScenarios();
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const scenarios = all.filter((item) =>
    item.steps.some((step) => step.userId && step.role === role),
  );
  const scenario = scenarios.find((item) => item.id === scenarioId);
  const steps = (scenario?.steps ?? [])
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => (step.userId ? step.role === role : role === "MANAGER"));
  const current = steps.find(({ index }) => index === stepIndex)?.step;

  if (scenarios.length === 0) {
    return null;
  }

  const pick = (index: number, step: IDemoStep) => {
    setStepIndex(index);
    if (step.userId) {
      onPick(step);
    }
  };

  return (
    <Scenarios>
      <ScenariosLabel>Сценарии для проверки</ScenariosLabel>
      <BadgeRow>
        {scenarios.map((item) => (
          <Badge
            key={item.id}
            type="button"
            $active={item.id === scenarioId}
            aria-pressed={item.id === scenarioId}
            onClick={() => {
              setScenarioId(item.id === scenarioId ? null : item.id);
              setStepIndex(null);
            }}
          >
            {item.title} · {item.minutes} мин
          </Badge>
        ))}
      </BadgeRow>
      {scenario && (
        <>
          <ScenarioNote>{scenario.outcome}</ScenarioNote>
          <BadgeRow aria-label="Шаги сценария">
            {steps.map(({ step, index }) => (
              <Badge
                key={`${scenario.id}-${index}`}
                type="button"
                $active={index === stepIndex}
                onClick={() => pick(index, step)}
              >
                {index + 1}. {step.name}
              </Badge>
            ))}
          </BadgeRow>
          {current && <ScenarioNote>{current.action}</ScenarioNote>}
        </>
      )}
    </Scenarios>
  );
}
