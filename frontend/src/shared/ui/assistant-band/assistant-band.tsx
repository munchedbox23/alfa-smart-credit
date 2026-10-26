import type { ReactNode } from "react";

import { AssistantMark } from "../assistant-mark";
import { Action, Band, Description, Mark, Text, Title } from "./styles";

const MARK_SIZE = 36;

interface IProps {
  title: string;
  description?: string;
  action: ReactNode;
  compact?: boolean;
}

export function AssistantBand(props: IProps) {
  const { title, description, action, compact = false } = props;

  return (
    <Band $compact={compact}>
      <Mark>
        <AssistantMark size={MARK_SIZE} />
      </Mark>
      <Text $compact={compact}>
        <Title>{title}</Title>
        {description && <Description>{description}</Description>}
      </Text>
      <Action>{action}</Action>
    </Band>
  );
}
