import styled from "styled-components";

export const Wrapper = styled.span`
  position: relative;
  display: inline-flex;
`;

export const Trigger = styled.button`
  display: inline-grid;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-circle);
  background: transparent;
  color: var(--color-light-text-secondary);
  cursor: pointer;
  place-items: center;

  &:hover,
  &[aria-expanded="true"] {
    background: var(--color-light-neutral-100);
    color: var(--color-light-text-primary);
  }

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 2px;
  }
`;

export const Panel = styled.div<{ $align: "start" | "end"; $wide: boolean }>`
  position: absolute;
  z-index: 10;
  top: calc(100% + 8px);
  ${({ $align }) => ($align === "end" ? "right: -8px;" : "left: -8px;")}
  width: ${({ $wide }) => ($wide ? "min(460px, calc(100vw - 32px))" : "min(360px, calc(100vw - 32px))")};
  max-height: ${({ $wide }) => ($wide ? "min(70vh, 640px)" : "none")};
  overflow-y: auto;
  padding: 16px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 16px;
  background: var(--color-light-base-bg-primary);
  box-shadow: 0 12px 32px rgb(0 0 0 / 14%);
  color: var(--color-light-text-primary);
  font-size: 14px;
  line-height: 20px;
`;
