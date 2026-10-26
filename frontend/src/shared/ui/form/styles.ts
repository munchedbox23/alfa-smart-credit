import styled, { css } from "styled-components";

const CONTROL_HEIGHT = "52px";

export const controlStyles = css`
  display: block;
  width: 100%;
  min-height: ${CONTROL_HEIGHT};
  padding: 0 16px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-surface);
  color: var(--cabinet-text);
  font-size: 16px;
  line-height: 19px;
  transition: border-color 0.15s ease;

  &::placeholder {
    color: var(--cabinet-muted);
  }

  &:focus-visible {
    border-color: var(--cabinet-ink);
    outline: 0;
  }

  &:disabled {
    background: var(--cabinet-bg);
    color: var(--cabinet-muted);
  }

  &:hover:not(:disabled) {
    border-color: var(--cabinet-muted);
  }

  &[aria-invalid="true"] {
    border-color: var(--cabinet-accent);
  }
`;

export const Field = styled.div`
  display: grid;
  align-content: start;
  gap: 10px;
  min-width: 0;
`;

export const Label = styled.label`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Hint = styled.p`
  margin-top: -6px;
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 13px;
`;

export const ErrorText = styled.p`
  margin-top: -6px;
  color: var(--cabinet-accent);
  font-size: 12px;
  line-height: 15px;
`;

export const Input = styled.input`
  ${controlStyles}
`;

export const SelectBox = styled.div`
  position: relative;

  svg {
    position: absolute;
    top: 50%;
    right: 16px;
    color: var(--cabinet-muted);
    transform: translateY(-50%);
    pointer-events: none;
  }
`;

export const Select = styled.select`
  ${controlStyles}
  padding-right: 44px;
  appearance: none;
  cursor: pointer;
`;

export const DateBox = styled.div`
  position: relative;
`;

export const DateText = styled.div`
  ${controlStyles}
  display: flex;
  align-items: center;

  ${DateBox}:focus-within & {
    border-color: var(--cabinet-ink);
  }
`;

export const DateNative = styled.input`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
`;

export const CheckLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;
  cursor: pointer;
`;

export const CheckNative = styled.input`
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--cabinet-accent);
  cursor: pointer;
`;

export const TextArea = styled.textarea`
  ${controlStyles}
  min-height: 112px;
  padding: 14px 16px;
  font-family: inherit;
  line-height: 22px;
  resize: vertical;
`;
