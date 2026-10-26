import type { CSSProperties } from "react";

import { UiIcon } from "../../assets/icons/ui-icon";
import { Item, Label, List, Marker, type StepState } from "./styles";

const CHECK_SIZE = 16;

interface IProps {
  steps: readonly string[];
  current: number;
  label: string;
}

function resolveState(index: number, current: number): StepState {
  if (index < current) {
    return "done";
  }

  return index === current ? "current" : "upcoming";
}

export function Stepper(props: IProps) {
  const { steps, current, label } = props;

  return (
    <List aria-label={label} style={{ "--stepper-columns": steps.length } as CSSProperties}>
      {steps.map((step, index) => {
        const state = resolveState(index, current);

        return (
          <Item key={step} $state={state} aria-current={state === "current" ? "step" : undefined}>
            <Marker $state={state}>
              {state === "done" ? <UiIcon name="check" size={CHECK_SIZE} /> : index + 1}
            </Marker>
            <Label>{step}</Label>
          </Item>
        );
      })}
    </List>
  );
}
