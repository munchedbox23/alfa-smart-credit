import { Link } from "react-router-dom";
import styled from "styled-components";

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Fields = styled.div`
  --form-control-bg-color: var(--color-light-base-bg-primary);
  --form-control-hover-bg-color: var(--color-light-base-bg-primary);
  --form-control-focus-bg-color: var(--color-light-base-bg-primary);
  --form-control-xl-border-radius: 10px;
  --form-control-l-border-radius: 10px;
  --form-control-mobile-bg-color: var(--color-light-base-bg-primary);
  --form-control-mobile-xl-border-radius: 10px;
  --form-control-mobile-l-border-radius: 10px;

  display: flex;
  flex-direction: column;
  gap: 14px;
`;

export const Field = styled.div`
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
`;

export const InputFrame = styled.div<{ $invalid: boolean }>`
  overflow: hidden;
  border: 1px solid
    ${({ $invalid }) =>
      $invalid
        ? "var(--color-light-status-negative)"
        : "var(--color-light-neutral-translucent-300)"};
  border-radius: 10px;

  &:focus-within {
    border-color: var(--color-light-neutral-1300);
  }
`;

export const FieldLabel = styled.div`
  display: flex;
  min-height: 18px;
  align-items: center;
  justify-content: space-between;
  color: var(--color-light-text-secondary);
  font-size: 13px;
  line-height: 18px;
`;

export const FieldCaption = styled.label`
  cursor: pointer;
`;

export const HintSlot = styled.span`
  display: inline-flex;
  margin-block: -3px;
`;

export const EyeButton = styled.button`
  display: inline-grid;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-light-text-secondary);
  cursor: pointer;
  place-items: center;

  &:hover {
    color: var(--color-light-text-primary);
  }

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 2px;
  }
`;

export const Options = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 14px;
  line-height: 20px;
`;

export const Legal = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 18px;
`;

export const LegalLink = styled(Link)`
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;

  &:hover {
    color: var(--color-light-text-primary);
  }
`;

export const Remember = styled.label`
  display: inline-flex;
  gap: 12px;
  align-items: center;
  cursor: pointer;
`;

export const Checkbox = styled.input`
  width: 24px;
  height: 24px;
  margin: 0;
  accent-color: var(--color-light-status-negative);
  cursor: pointer;
`;

export const Message = styled.p`
  margin: 0;
  color: var(--color-light-text-negative);
  font-size: 14px;
  line-height: 20px;
`;

export const DemoList = styled.ul`
  display: flex;
  margin: 12px 0 0;
  padding: 0;
  flex-direction: column;
  gap: 4px;
  list-style: none;
`;

export const DemoListItem = styled.li`
  margin: 0;
`;

export const DemoItem = styled.button`
  display: flex;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  flex-direction: column;
  gap: 2px;
  text-align: left;

  &:hover {
    background: var(--color-light-neutral-100);
  }

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 1px;
  }
`;

export const DemoItemHint = styled.small`
  color: var(--color-light-text-secondary);
  font-size: 13px;
`;

export const DemoTitle = styled.p`
  margin: 0;
  font-weight: 500;
`;

export const DemoNote = styled.p`
  margin: 8px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 13px;
  line-height: 18px;
`;

export const ScenarioCard = styled.section`
  display: flex;
  margin-top: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--color-light-neutral-100);
  flex-direction: column;
  gap: 8px;
`;

export const ScenarioHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
`;

export const ScenarioTitle = styled.h3`
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
`;

export const ScenarioMinutes = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 12px;
  white-space: nowrap;
`;

export const ScenarioOutcome = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 13px;
  line-height: 18px;
`;

export const ScenarioSteps = styled.ol`
  display: flex;
  margin: 0;
  padding: 0;
  flex-direction: column;
  gap: 8px;
  list-style: none;
`;

export const ScenarioStep = styled.li`
  display: flex;
  margin: 0;
  flex-direction: column;
  gap: 2px;
`;

export const ScenarioStepButton = styled.button`
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-light-text-primary);
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  line-height: 18px;
  text-align: left;

  &:disabled {
    color: var(--color-light-text-secondary);
    cursor: default;
  }

  &:hover:not(:disabled) {
    text-decoration: underline;
  }
`;

export const ScenarioStepAction = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 13px;
  line-height: 18px;
`;

export const DemoSectionTitle = styled(DemoTitle)`
  margin-top: 20px;
`;

export const ScenarioStepLabel = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 13px;
  font-weight: 700;
  line-height: 18px;
`;
