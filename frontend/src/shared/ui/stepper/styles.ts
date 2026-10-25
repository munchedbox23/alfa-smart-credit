import styled from "styled-components";

export type StepState = "done" | "current" | "upcoming";

interface IStateProps {
  $state: StepState;
}

const MARKER_COLORS: Record<StepState, string> = {
  current: "background: var(--cabinet-accent); color: #fff;",
  done: "background: var(--cabinet-tone-mint); color: var(--cabinet-success);",
  upcoming: "background: var(--cabinet-surface); color: var(--cabinet-muted);",
};

export const List = styled.ol`
  display: grid;
  grid-template-columns: repeat(var(--stepper-columns), minmax(0, 1fr));
  margin: 0 0 20px;
  padding: 0;
  list-style: none;

  @media (width <= 767px) {
    gap: 8px;
  }
`;

export const Item = styled.li<IStateProps>`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  color: ${({ $state }) => ($state === "current" ? "var(--cabinet-text)" : "var(--cabinet-muted)")};
  font-size: 14px;
  line-height: 17px;

  @media (width <= 767px) {
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    line-height: 15px;
    text-align: center;
  }
`;

export const Marker = styled.span<IStateProps>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 700;
  ${({ $state }) => MARKER_COLORS[$state]}
`;

export const Label = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
