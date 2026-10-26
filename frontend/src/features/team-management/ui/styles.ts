import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Box = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: flex-start;
  justify-content: space-between;
`;

export const HeadText = styled.div`
  display: grid;
  gap: 8px;
  max-width: 560px;
`;

export const Title = styled.h2`
  color: var(--cabinet-text);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
`;

export const Lead = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 21px;
`;

export const Rows = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 16px 0;
  border-top: 1px solid var(--cabinet-border);

  &:first-child {
    border-top: 0;
    padding-top: 0;
  }

  @media (width <= 767px) {
    grid-template-columns: 44px minmax(0, 1fr);
  }
`;

export const Avatar = styled.span<{ $muted?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: ${({ $muted }) => ($muted ? "var(--cabinet-bg)" : "var(--cabinet-tone-lilac)")};
  color: var(--cabinet-ink);
  font-size: 15px;
  font-weight: 700;
`;

export const Person = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;
`;

export const Name = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: center;
  color: var(--cabinet-text);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
`;

export const Meta = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const RightChips = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Actions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;

  @media (width <= 767px) {
    grid-column: 2;
    flex-wrap: wrap;
  }
`;

export const SmallButton = styled.button<{ $danger?: boolean }>`
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--cabinet-border);
  border-radius: 10px;
  background: var(--cabinet-surface);
  color: ${({ $danger }) => ($danger ? "var(--cabinet-accent)" : "var(--cabinet-text)")};
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  cursor: pointer;
  transition: border-color 0.15s ease;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: ${({ $danger }) => ($danger ? "var(--cabinet-accent)" : "var(--cabinet-muted)")};
  }
`;

export const Subheading = styled.h3`
  color: var(--cabinet-text);
  font-size: 16px;
  font-weight: 700;
  line-height: 20px;
`;

export const Empty = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 20px;
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
`;

export const RightsList = styled.fieldset`
  display: grid;
  gap: 10px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`;

export const Legend = styled.legend`
  margin-bottom: 10px;
  padding: 0;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const RightOption = styled.label<{ $checked: boolean }>`
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid ${({ $checked }) => ($checked ? "var(--cabinet-ink)" : "var(--cabinet-border)")};
  border-radius: var(--cabinet-radius-control);
  background: ${({ $checked }) => ($checked ? "var(--cabinet-tone-lilac)" : "var(--cabinet-surface)")};
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;

  input {
    width: 18px;
    height: 18px;
    margin: 1px 0 0;
    accent-color: var(--cabinet-accent);
    cursor: pointer;
  }
`;

export const OptionText = styled.span`
  display: grid;
  gap: 4px;
`;

export const OptionTitle = styled.span`
  color: var(--cabinet-text);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
`;

export const OptionHint = styled.span`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const FormError = styled.p`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-tone-peach);
  color: var(--cabinet-accent);
  font-size: 13px;
  line-height: 18px;
`;

export const LinkField = styled.input`
  width: 100%;
  min-height: 52px;
  padding: 0 16px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
`;
