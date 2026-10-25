import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Column = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Chat = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 24px;
  min-width: 0;
  min-height: 646px;
  padding: 24px;
`;

export const Head = styled.header`
  display: flex;
  gap: 16px;
  align-items: center;
  padding-bottom: 2px;
`;

export const HeadTitle = styled.h2`
  color: var(--cabinet-ink);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Thread = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const UserBubble = styled.p`
  width: fit-content;
  max-width: min(582px, 100%);
  justify-self: end;
  padding: 18px 20px;
  border-radius: 16px;
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 25px;
`;

export const AssistantBubble = styled.div`
  display: grid;
  gap: 16px;
  max-width: 704px;
  padding: 24px;
  border-radius: 20px;
  background: var(--cabinet-tone-lilac);
  color: var(--cabinet-ink);
  font-size: 14px;
  line-height: 24px;
`;

export const Headline = styled.h3`
  max-width: 440px;
  color: var(--cabinet-ink);
  font-size: 22px;
  font-weight: 700;
  line-height: 31px;

  @media (width <= 767px) {
    font-size: 20px;
    line-height: 26px;
  }
`;

export const ReasonsTitle = styled.p`
  color: var(--cabinet-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const Reasons = styled.ul`
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;

  li::before {
    content: "• ";
  }
`;

export const Actions = styled.div`
  display: grid;
  gap: 16px;
  justify-items: start;
`;

export const Note = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Composer = styled.form`
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 60px;
  padding: 0 16px 0 20px;
  border: 1px solid var(--cabinet-border);
  border-radius: 16px;
  background: var(--cabinet-surface);

  &:focus-within {
    border-color: var(--cabinet-ink);
  }
`;

export const ComposerInput = styled.input`
  flex: 1;
  min-width: 0;
  height: 56px;
  border: 0;
  background: transparent;
  color: var(--cabinet-text);
  font-size: 15px;
  line-height: 18px;

  &::placeholder {
    color: var(--cabinet-muted);
  }

  &:focus-visible {
    outline: 0;
  }
`;

export const SendButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--cabinet-radius-control);
  background: transparent;
  color: var(--cabinet-accent);
  cursor: pointer;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: var(--cabinet-accent-soft);
  }
`;

export const Typing = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;
