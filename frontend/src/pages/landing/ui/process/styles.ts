import styled from "styled-components";

export const StepsSection = styled.div`
  padding: 32px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 28px;

  @media (width <= 520px) {
    padding: 22px;
  }
`;

export const Steps = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 26px;

  @media (width <= 820px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px 0;
  }

  @media (width <= 520px) {
    grid-template-columns: 1fr;
  }
`;

export const Step = styled.article`
  min-width: 0;
  padding-inline: 30px;
  border-left: 1px solid var(--color-light-neutral-translucent-200);

  &:first-child {
    padding-left: 0;
    border-left: 0;
  }

  h3 {
    margin: 17px 0 0;
    font-size: 18px;
    line-height: 1.3;
  }

  @media (width <= 820px) {
    &:nth-child(3) {
      padding-left: 0;
      border-left: 0;
    }
  }

  @media (width <= 520px) {
    &,
    &:first-child,
    &:nth-child(3) {
      padding: 0 0 22px;
      border-bottom: 1px solid var(--color-light-neutral-translucent-200);
      border-left: 0;
    }

    &:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }
  }
`;

export const StepText = styled.p`
  margin: 8px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 1.45;
`;

export const StepNumber = styled.span<{ $active: boolean }>`
  display: grid;
  width: 34px;
  height: 34px;
  border-radius: var(--border-radius-circle);
  background: ${({ $active }) => ($active ? "#fff0ec" : "var(--color-light-neutral-100)")};
  color: ${({ $active }) =>
    $active ? "var(--color-light-text-negative)" : "var(--color-light-text-primary)"};
  font-size: 14px;
  place-items: center;
`;
