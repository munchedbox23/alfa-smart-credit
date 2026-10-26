import type { ReactNode } from "react";

import { type ChipTone, StyledChip } from "./styles";

interface IProps {
  tone?: ChipTone;
  children: ReactNode;
}

export function Chip(props: IProps) {
  const { tone = "white", children } = props;

  return <StyledChip $tone={tone}>{children}</StyledChip>;
}
