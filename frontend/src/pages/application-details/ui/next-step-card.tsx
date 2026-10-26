import { type INextStep } from "@entities/credit-application";

import { DETAILS_COPY } from "../constants";
import { NextStep, NextStepItem, NextStepLabel, NextStepText } from "./styles";

interface IProps {
  step: INextStep;
}

export function NextStepCard(props: IProps) {
  const { step } = props;
  const { nextStep } = DETAILS_COPY;

  return (
    <NextStep $tone={step.tone} aria-label={nextStep.title}>
      <NextStepItem>
        <NextStepLabel>{nextStep.what}</NextStepLabel>
        <NextStepText $strong>{step.what}</NextStepText>
      </NextStepItem>
      <NextStepItem>
        <NextStepLabel>{nextStep.why}</NextStepLabel>
        <NextStepText>{step.why}</NextStepText>
      </NextStepItem>
      <NextStepItem>
        <NextStepLabel>{nextStep.action}</NextStepLabel>
        <NextStepText $strong={step.tone === "action"}>{step.action}</NextStepText>
      </NextStepItem>
      <NextStepItem>
        <NextStepLabel>{nextStep.owner}</NextStepLabel>
        <NextStepText>{step.owner}</NextStepText>
      </NextStepItem>
    </NextStep>
  );
}
