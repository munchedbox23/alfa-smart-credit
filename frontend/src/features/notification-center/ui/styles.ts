import styled from "styled-components";

import type { NotificationTone } from "../constants";

export const Wrapper = styled.div`
  position: relative;
`;

export const Trigger = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--shell-control-border, var(--cabinet-border));
  border-radius: var(--cabinet-radius-control);
  background: var(--shell-control-bg, var(--cabinet-surface));
  color: var(--shell-control-color, var(--cabinet-text));
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease;

  &:hover,
  &[aria-expanded="true"] {
    border-color: var(--cabinet-accent);
    color: var(--cabinet-accent);
  }
`;

export const Badge = styled.span`
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 20px;
  height: 20px;
  padding-inline: 5px;
  border: 2px solid var(--shell-badge-ring, var(--cabinet-surface));
  border-radius: 10px;
  background: var(--cabinet-accent);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

export const Panel = styled.div`
  position: absolute;
  z-index: 40;
  top: calc(100% + 12px);
  right: 0;
  display: flex;
  flex-direction: column;
  width: 408px;
  max-height: min(640px, calc(100dvh - 96px));
  overflow: hidden;
  border: 1px solid var(--cabinet-border);
  border-radius: 20px;
  background: var(--cabinet-surface);
  box-shadow: 0 24px 56px rgb(36 35 63 / 18%);
  color: var(--cabinet-text);

  @media (width <= 560px) {
    position: fixed;
    top: 72px;
    right: 12px;
    left: 12px;
    width: auto;
  }
`;

export const PanelHead = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 12px;
`;

export const PanelTitle = styled.h2`
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const TextButton = styled.button`
  padding: 6px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--cabinet-link);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  cursor: pointer;

  &:disabled {
    color: var(--cabinet-muted);
    cursor: default;
  }

  &:hover:not(:disabled) {
    background: var(--cabinet-bg);
  }
`;

export const List = styled.ul`
  display: grid;
  gap: 2px;
  min-height: 0;
  margin: 0;
  padding: 0 8px 8px;
  overflow-y: auto;
  list-style: none;
`;

export const ItemButton = styled.button<{ $unread: boolean }>`
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 14px;
  background: ${({ $unread }) => ($unread ? "var(--cabinet-bg)" : "transparent")};
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--cabinet-bg);
  }
`;

const TONES: Record<NotificationTone, string> = {
  mint: "var(--cabinet-tone-mint)",
  peach: "var(--cabinet-tone-peach)",
  sand: "var(--cabinet-tone-sand)",
  lilac: "var(--cabinet-tone-lilac)",
};

export const Glyph = styled.span<{ $tone: NotificationTone }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: ${({ $tone }) => TONES[$tone]};
  color: var(--cabinet-ink);
`;

export const ItemText = styled.span`
  display: grid;
  gap: 4px;
  min-width: 0;
`;

export const ItemTitle = styled.span<{ $unread: boolean }>`
  font-size: 14px;
  font-weight: ${({ $unread }) => ($unread ? 700 : 500)};
  line-height: 18px;
`;

export const ItemBody = styled.span`
  display: -webkit-box;
  overflow: hidden;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 18px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

export const ItemMeta = styled.span`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const UnreadDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--cabinet-accent);
`;

export const Empty = styled.p`
  margin: 0;
  padding: 28px 24px 32px;
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 22px;
  text-align: center;
`;

export const Notice = styled.div`
  display: grid;
  gap: 8px;
  justify-items: start;
  padding: 16px 20px 20px;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 20px;
`;

export const Footer = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 12px 20px;
  border-top: 1px solid var(--cabinet-border);
  background: var(--cabinet-bg);
`;

export const SwitchLabel = styled.label`
  display: inline-flex;
  gap: 10px;
  align-items: center;
  min-width: 0;
  color: var(--cabinet-text);
  font-size: 13px;
  line-height: 16px;
  cursor: pointer;
`;

export const SwitchInput = styled.input`
  position: relative;
  flex: none;
  width: 34px;
  height: 20px;
  margin: 0;
  border-radius: 10px;
  background: #c9cbd1;
  appearance: none;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s ease;
  }

  &:checked {
    background: var(--cabinet-accent);
  }

  &:checked::after {
    transform: translateX(14px);
  }

  &:focus-visible {
    outline: 2px solid var(--cabinet-link);
    outline-offset: 2px;
  }
`;

export const Pager = styled.div`
  display: inline-flex;
  gap: 4px;
  align-items: center;
  flex: none;
`;

export const PagerInfo = styled.span`
  color: var(--cabinet-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;

export const MailForm = styled.form`
  display: grid;
  gap: 16px;
`;

export const MailNote = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 19px;
`;
