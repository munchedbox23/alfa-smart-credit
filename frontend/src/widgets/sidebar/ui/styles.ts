import { Button } from "@alfalab/core-components-button";
import styled from "styled-components";

export const Container = styled.aside`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--gap-24);
  padding: var(--gap-24);
  background: var(--color-light-base-bg-primary);
  border-right: 1px solid var(--color-light-neutral-translucent-200);

  @media (max-width: 767px) {
    gap: var(--gap-12);
    border-right: 0;
    border-bottom: 1px solid var(--color-light-neutral-translucent-200);
  }
`;

export const Navigation = styled.nav`
  display: grid;
  gap: var(--gap-8);
  width: 100%;
`;

export const NavigationButton = styled(Button)`
  justify-content: flex-start;
  text-align: left;

  &[aria-current="page"] {
    background: var(--color-light-neutral-translucent-200);
    color: var(--color-light-text-primary);
  }
`;
