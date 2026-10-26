import { Typography } from "@alfalab/core-components-typography";

import { LANDING_SECTION_IDS } from "@shared/constants";

import { PROCESS_STEPS } from "../../model";
import { Section, SectionSubtitle, SectionTitle } from "../styles";
import { Step, StepNumber, StepText, Steps, StepsSection } from "./styles";

export function ProcessSection() {
  return (
    <Section id={LANDING_SECTION_IDS.steps}>
      <StepsSection>
        <SectionTitle tag="h2" view="large" font="system" weight="medium">
          От расчёта до финансирования
        </SectionTitle>
        <SectionSubtitle>Все этапы и действия — в вашем кредитном кабинете</SectionSubtitle>
        <Steps>
          {PROCESS_STEPS.map((step, index) => (
            <Step key={step.title}>
              <StepNumber $active={index === 0}>{index + 1}</StepNumber>
              <Typography.Title tag="h3" view="xsmall" font="system" weight="medium">
                {step.title}
              </Typography.Title>
              <StepText>{step.description}</StepText>
            </Step>
          ))}
        </Steps>
      </StepsSection>
    </Section>
  );
}
