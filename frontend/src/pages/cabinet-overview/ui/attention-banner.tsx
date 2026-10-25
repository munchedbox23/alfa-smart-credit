import type { ReactNode } from "react";

import { UiIcon } from "@shared/assets";

import {
  AttentionAction,
  AttentionBox,
  AttentionDescription,
  AttentionIcon,
  AttentionText,
  AttentionTitle,
} from "./styles";

const ICON_SIZE = 20;

interface IProps {
  icon: "bell" | "lock";
  title: string;
  description: string;
  action: ReactNode;
}

export function AttentionBanner(props: IProps) {
  const { icon, title, description, action } = props;

  return (
    <AttentionBox>
      <AttentionIcon>
        <UiIcon name={icon} size={ICON_SIZE} />
      </AttentionIcon>
      <AttentionText>
        <AttentionTitle>{title}</AttentionTitle>
        <AttentionDescription>{description}</AttentionDescription>
      </AttentionText>
      <AttentionAction>{action}</AttentionAction>
    </AttentionBox>
  );
}
