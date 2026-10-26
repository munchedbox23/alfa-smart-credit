import { type IDemoScenario, type IDemoStep, useDemoScenarios } from "@entities/demo-profile";
import type { UserRole } from "@shared/types";

import {
  ScenarioCard,
  ScenarioHead,
  ScenarioMinutes,
  ScenarioOutcome,
  ScenarioStep,
  ScenarioStepAction,
  ScenarioStepButton,
  ScenarioStepLabel,
  ScenarioSteps,
  ScenarioTitle,
} from "./styles";

interface IProps {
  role: UserRole;
  onPick: (step: IDemoStep) => void;
}

function StepWho(props: { step: IDemoStep }) {
  const { step } = props;

  return (
    <>
      {step.name}
      {step.companyName ? ` · ${step.companyName}` : " · сотрудник банка"}
    </>
  );
}

function Scenario(props: IProps & { scenario: IDemoScenario }) {
  const { scenario, role, onPick } = props;

  return (
    <ScenarioCard>
      <ScenarioHead>
        <ScenarioTitle>{scenario.title}</ScenarioTitle>
        <ScenarioMinutes>≈ {scenario.minutes} мин</ScenarioMinutes>
      </ScenarioHead>
      <ScenarioOutcome>{scenario.outcome}</ScenarioOutcome>
      <ScenarioSteps>
        {scenario.steps.map((step, index) => (
          <ScenarioStep key={`${step.userId}-${step.action}`}>
            {!step.userId ? (
              <ScenarioStepLabel>
                {index + 1}. {step.name}
              </ScenarioStepLabel>
            ) : step.role === role ? (
              <ScenarioStepButton type="button" onClick={() => onPick(step)}>
                {index + 1}. <StepWho step={step} />
              </ScenarioStepButton>
            ) : (
              <ScenarioStepButton type="button" disabled>
                {index + 1}. <StepWho step={step} />
                {role === "ENTREPRENEUR" ? " — вход на странице сотрудников" : " — вход клиента"}
              </ScenarioStepButton>
            )}
            <ScenarioStepAction>{step.action}</ScenarioStepAction>
          </ScenarioStep>
        ))}
      </ScenarioSteps>
    </ScenarioCard>
  );
}

export function DemoScenarios(props: IProps) {
  const { data: scenarios = [] } = useDemoScenarios();

  if (scenarios.length === 0) {
    return null;
  }

  return (
    <>
      {scenarios.map((scenario) => (
        <Scenario key={scenario.id} scenario={scenario} role={props.role} onPick={props.onPick} />
      ))}
    </>
  );
}
