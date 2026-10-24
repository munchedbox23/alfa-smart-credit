import styled from "styled-components";

export const Benefits = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1.08fr;
  gap: 16px;
  padding-bottom: 17px;
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);

  @media (width <= 820px) {
    grid-template-columns: 1fr;
  }

  @media (width <= 520px) {
    gap: 10px;
  }
`;

export const Benefit = styled.div`
  display: flex;
  min-height: 64px;
  gap: 12px;
  align-items: center;
  padding: 16px 20px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 16px;
  background: var(--color-light-base-bg-primary);
  font-size: 16px;
  line-height: 22px;
`;

export const BenefitIcon = styled.span`
  display: grid;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: var(--border-radius-circle);
  background: #fff0ec;
  color: var(--color-light-status-negative);
  place-items: center;
`;
