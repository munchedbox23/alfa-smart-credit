import styled from "styled-components";

export const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 574px) minmax(420px, 613px);
  gap: 77px;
  padding: 16px 16px 16px 32px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 24px;

  @media (width <= 1180px) {
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    padding-left: 24px;
  }

  @media (width <= 820px) {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 20px;
  }
`;

export const Controls = styled.div`
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding-block: 16px;
`;

export const Heading = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 20px;
`;

export const Range = styled.input`
  width: calc(100% - 20px);
  height: 4px;
  margin: -16px 10px 0;
  accent-color: var(--color-light-status-negative);
  cursor: pointer;
`;

export const RangeLabels = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: -6px;
  color: var(--color-light-text-secondary);
  font-size: 11px;
  line-height: 15px;
`;

export const FieldGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  align-items: end;

  @media (width <= 520px) {
    grid-template-columns: 1fr;
  }
`;

export const TermField = styled.label`
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
`;

export const TermLabel = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 20px;
`;

export const TermSelect = styled.select`
  width: 100%;
  height: 56px;
  padding: 0 16px;
  border: 1px solid var(--color-light-neutral-translucent-300);
  border-radius: 8px;
  background: var(--color-light-base-bg-primary);
  color: var(--color-light-text-primary);
  cursor: pointer;
  font: inherit;

  &:hover {
    border-color: var(--color-light-neutral-translucent-500);
  }

  &:focus-visible {
    border-color: var(--color-light-neutral-1300);
    outline: 2px solid var(--color-light-neutral-1300);
    outline-offset: 1px;
  }
`;

export const StaticField = styled.div`
  display: flex;
  min-height: 56px;
  flex-direction: column;
  justify-content: center;
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--color-light-neutral-100);
`;

export const StaticLabel = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 16px;
`;

export const StaticValue = styled.strong`
  margin-top: 2px;
  font-size: 18px;
  font-weight: 500;
  line-height: 24px;
`;

export const ProductDescription = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 1.5;
`;

export const Condition = styled.div`
  padding: 16px;
  border-radius: 12px;
  background: var(--color-light-neutral-100);
`;

export const Conditions = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 8px 0 0;

  @media (width <= 520px) {
    grid-template-columns: 1fr;
  }
`;

export const ConditionTerm = styled.dt`
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 16px;
`;

export const ConditionValue = styled.dd`
  margin: 5px 0 0;
  font-size: 18px;
  font-weight: 500;
  line-height: 24px;
`;

export const Result = styled.div`
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  padding: 32px;
  border-radius: 16px;
  background: #fff8f5;

  @media (width <= 520px) {
    padding: 22px;
  }
`;

export const ResultLabel = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 20px;
`;

export const Value = styled.strong`
  margin-top: 6px;
  font-size: 48px;
  font-weight: 500;
  line-height: 1.18;
  letter-spacing: -0.04em;
  white-space: nowrap;

  @media (width <= 1180px) {
    font-size: 40px;
  }

  @media (width <= 520px) {
    font-size: 34px;
    white-space: normal;
  }
`;

export const ResultTitle = styled.strong`
  margin-top: 6px;
  font-size: 32px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: -0.025em;
`;

export const ResultDescription = styled.p`
  margin: 18px 0 24px;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 1.5;
`;

export const DetailList = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 9px 20px;
  margin-block: 24px;
  font-size: 16px;
  line-height: 20px;
`;

export const DetailLabel = styled.span`
  color: var(--color-light-text-secondary);
`;

export const DetailValue = styled.strong`
  font-weight: 500;
  text-align: right;
`;

export const Disclaimer = styled.p`
  margin: 10px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 1.5;
`;
