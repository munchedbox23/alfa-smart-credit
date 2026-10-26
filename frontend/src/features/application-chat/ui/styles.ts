import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Box = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 24px;

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const Head = styled.div`
  display: grid;
  gap: 6px;
`;

export const Title = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Lead = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 19px;
`;

export const Thread = styled.ol`
  display: grid;
  gap: 14px;
  max-height: 420px;
  margin: 0;
  padding: 4px 4px 4px 0;
  overflow-y: auto;
  list-style: none;
  overscroll-behavior: contain;
`;

export const Item = styled.li<{ $mine: boolean }>`
  display: grid;
  justify-items: ${({ $mine }) => ($mine ? "end" : "start")};
  gap: 6px;
`;

export const Bubble = styled.div<{ $mine: boolean; $bank: boolean }>`
  max-width: min(520px, 88%);
  padding: 12px 16px;
  border-radius: ${({ $mine }) => ($mine ? "18px 18px 4px 18px" : "18px 18px 18px 4px")};
  background: ${({ $mine, $bank }) =>
    $mine ? "var(--cabinet-ink)" : $bank ? "var(--cabinet-tone-lilac)" : "var(--cabinet-bg)"};
  color: ${({ $mine }) => ($mine ? "#fff" : "var(--cabinet-text)")};
  font-size: 14px;
  line-height: 21px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

export const Meta = styled.p`
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Divider = styled.li`
  display: flex;
  gap: 12px;
  align-items: center;
  color: var(--cabinet-accent);
  font-size: 12px;
  font-weight: 700;
  line-height: 15px;

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--cabinet-accent);
    opacity: 0.35;
  }
`;

export const Empty = styled.p`
  padding: 20px;
  border-radius: 16px;
  background: var(--cabinet-bg);
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 21px;
  text-align: center;
`;

export const Composer = styled.form`
  display: grid;
  gap: 10px;
`;

export const Textarea = styled.textarea`
  display: block;
  width: 100%;
  min-height: 84px;
  max-height: 220px;
  padding: 14px 16px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-surface);
  color: var(--cabinet-text);
  font: inherit;
  font-size: 14px;
  line-height: 21px;
  resize: vertical;

  &::placeholder {
    color: var(--cabinet-muted);
  }

  &:focus-visible {
    border-color: var(--cabinet-ink);
    outline: 0;
  }
`;

export const ComposerBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
`;

export const Hint = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Notice = styled.p<{ $tone?: "error" }>`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: ${({ $tone }) => ($tone === "error" ? "var(--cabinet-tone-peach)" : "var(--cabinet-bg)")};
  color: ${({ $tone }) => ($tone === "error" ? "var(--cabinet-accent)" : "var(--cabinet-muted)")};
  font-size: 13px;
  line-height: 18px;
`;

export const Attachments = styled.ul<{ $withText: boolean }>`
  display: grid;
  gap: 6px;
  margin: ${({ $withText }) => ($withText ? "10px 0 0" : "0")};
  padding: 0;
  list-style: none;
`;

export const Attachment = styled.a<{ $mine: boolean }>`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  max-width: 100%;
  padding: 6px 10px;
  border-radius: 10px;
  background: ${({ $mine }) => ($mine ? "rgb(255 255 255 / 14%)" : "rgb(36 35 63 / 8%)")};
  color: inherit;
  font-size: 13px;
  line-height: 18px;
  text-decoration: none;
  overflow-wrap: anywhere;

  &:hover {
    text-decoration: underline;
  }
`;

export const Chip = styled.span`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  padding: 6px 6px 6px 12px;
  border-radius: 10px;
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-size: 13px;
  line-height: 18px;

  button {
    width: 22px;
    height: 22px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--cabinet-muted);
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
  }

  button:hover {
    background: var(--cabinet-border);
    color: var(--cabinet-text);
  }
`;

export const ComposerButtons = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

export const AttachButton = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-surface);
  color: var(--cabinet-text);
  cursor: pointer;

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  &:hover {
    border-color: var(--cabinet-muted);
  }

  &:focus-within {
    outline: 3px solid var(--cabinet-tone-lilac);
    outline-offset: 2px;
  }
`;
