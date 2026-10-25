import styled, { css } from "styled-components";

export type SurfaceTone = "white" | "peach" | "lilac" | "mint" | "teal" | "sand" | "ink";

const TONE_BACKGROUND: Record<SurfaceTone, string> = {
  white: "var(--cabinet-surface)",
  peach: "var(--cabinet-tone-peach)",
  lilac: "var(--cabinet-tone-lilac)",
  mint: "var(--cabinet-tone-mint)",
  teal: "var(--cabinet-tone-teal)",
  sand: "var(--cabinet-tone-sand)",
  ink: "var(--cabinet-ink)",
};

interface IStyleProps {
  $tone: SurfaceTone;
}

export const StyledSurface = styled.div<IStyleProps>`
  min-width: 0;
  border-radius: var(--cabinet-radius-card);
  background: ${({ $tone }) => TONE_BACKGROUND[$tone]};

  ${({ $tone }) =>
    $tone === "white" &&
    css`
      border: 1px solid var(--cabinet-border);
    `}
`;
