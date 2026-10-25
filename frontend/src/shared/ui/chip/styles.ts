import styled from "styled-components";

export type ChipTone = "white" | "neutral" | "success" | "warning";

const TONE: Record<ChipTone, { background: string; color: string }> = {
  white: { background: "var(--cabinet-surface)", color: "var(--cabinet-muted)" },
  neutral: { background: "var(--cabinet-bg)", color: "var(--cabinet-muted)" },
  success: { background: "var(--cabinet-tone-mint)", color: "var(--cabinet-success)" },
  warning: { background: "var(--cabinet-tone-sand)", color: "var(--cabinet-warning)" },
};

interface IStyleProps {
  $tone: ChipTone;
}

export const StyledChip = styled.span<IStyleProps>`
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 12px;
  border-radius: var(--cabinet-radius-chip);
  background: ${({ $tone }) => TONE[$tone].background};
  color: ${({ $tone }) => TONE[$tone].color};
  font-size: 12px;
  line-height: 15px;
`;
