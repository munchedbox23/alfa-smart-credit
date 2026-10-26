import { Link } from "react-router-dom";
import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Heading = styled.div`
  display: grid;
  gap: 6px;
`;

export const Title = styled.h1`
  color: var(--bank-ink);
  font-size: 30px;
  font-weight: 700;
  line-height: 36px;

  @media (width <= 767px) {
    font-size: 26px;
    line-height: 31px;
  }
`;

export const Lead = styled.p`
  color: var(--bank-muted);
  font-size: 15px;
  line-height: 22px;
`;

export const Groups = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;

  @media (width <= 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width <= 520px) {
    gap: 10px;
  }
`;

const GROUP_TONES = {
  violet: { fg: "var(--bank-violet)", bg: "var(--bank-violet-soft)" },
  amber: { fg: "var(--bank-amber)", bg: "var(--bank-amber-soft)" },
  blue: { fg: "var(--bank-blue)", bg: "var(--bank-blue-soft)" },
  green: { fg: "var(--bank-green)", bg: "var(--bank-green-soft)" },
} as const;

export const GroupTab = styled.button<{ $tone: keyof typeof GROUP_TONES; $active: boolean }>`
  position: relative;
  display: grid;
  gap: 4px;
  align-content: start;
  padding: 18px 20px;
  overflow: hidden;
  border: 1px solid
    ${({ $active, $tone }) => ($active ? GROUP_TONES[$tone].fg : "var(--bank-line)")};
  border-radius: var(--bank-radius-lg);
  background: ${({ $active, $tone }) => ($active ? GROUP_TONES[$tone].bg : "var(--bank-card)")};
  box-shadow: ${({ $active }) => ($active ? "none" : "var(--bank-shadow)")};
  color: var(--bank-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    transform 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    border-color: ${({ $tone }) => GROUP_TONES[$tone].fg};
  }

  &::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 64px;
    height: 64px;
    border-radius: 0 0 0 64px;
    background: ${({ $tone }) => GROUP_TONES[$tone].bg};
    opacity: ${({ $active }) => ($active ? 0 : 0.7)};
  }

  @media (width <= 520px) {
    padding: 14px;
  }
`;

export const GroupTitle = styled.span<{ $tone: keyof typeof GROUP_TONES }>`
  position: relative;
  z-index: 1;
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: ${({ $tone }) => GROUP_TONES[$tone].fg};
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;

  &::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentcolor;
  }
`;

export const GroupCount = styled.span`
  position: relative;
  z-index: 1;
  font-size: 34px;
  font-weight: 700;
  line-height: 40px;
  font-variant-numeric: tabular-nums;

  @media (width <= 520px) {
    font-size: 28px;
    line-height: 34px;
  }
`;

export const GroupCaption = styled.span`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
`;

export const SearchBox = styled.label`
  position: relative;
  display: block;
  flex: 1 1 280px;
  min-width: 0;
  max-width: 420px;
`;

export const SearchGlyph = styled.span`
  position: absolute;
  top: 50%;
  left: 14px;
  display: inline-flex;
  color: var(--bank-muted);
  transform: translateY(-50%);
  pointer-events: none;
`;

export const SearchField = styled.input`
  width: 100%;
  height: 42px;
  padding: 0 14px 0 42px;
  border: 1px solid var(--bank-line-strong);
  border-radius: var(--bank-radius-md);
  background: var(--bank-card);
  color: var(--bank-ink);
  font-size: 14px;

  &::placeholder {
    color: var(--bank-muted);
  }

  &:focus-visible {
    border-color: var(--bank-violet);
    outline: 3px solid var(--bank-violet-soft);
  }
`;

export const ToolbarRight = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-left: auto;

  @media (width <= 767px) {
    width: 100%;
    margin-left: 0;
  }
`;

export const SelectField = styled.select`
  height: 38px;
  padding: 0 34px 0 12px;
  border: 1px solid var(--bank-line-strong);
  border-radius: var(--bank-radius-sm);
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%236c6e86' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E")
      no-repeat right 12px center,
    var(--bank-card);
  color: var(--bank-ink);
  font-size: 13px;
  appearance: none;
  cursor: pointer;

  &:focus-visible {
    border-color: var(--bank-violet);
    outline: 3px solid var(--bank-violet-soft);
  }
`;

export const Banner = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: var(--bank-radius-md);
  background: var(--bank-violet-soft);
  color: var(--bank-violet);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const BannerButton = styled.button`
  min-height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: 9px;
  background: var(--bank-violet);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
`;

export const TableWrap = styled.div`
  overflow-x: auto;

  @media (width <= 960px) {
    display: none;
  }
`;

export const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
`;

export const HeadCell = styled.th<{ $align?: "right" }>`
  padding: 14px 20px;
  border-bottom: 1px solid var(--bank-line);
  background: #fafaff;
  color: var(--bank-muted);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 15px;
  text-align: ${({ $align }) => $align ?? "left"};
  text-transform: uppercase;
  white-space: nowrap;
`;

export const Row = styled.tr<{ $alert?: boolean }>`
  position: relative;
  cursor: pointer;
  transition: background-color 0.12s ease;

  &:hover {
    background: #f8f8fd;
  }

  & + & td {
    border-top: 1px solid var(--bank-line);
  }

  td:first-child {
    box-shadow: ${({ $alert }) => ($alert ? "inset 3px 0 0 var(--bank-red)" : "none")};
  }
`;

export const Cell = styled.td<{ $align?: "right" }>`
  padding: 16px 20px;
  vertical-align: middle;
  text-align: ${({ $align }) => $align ?? "left"};
`;

export const Stack = styled.div`
  display: grid;
  gap: 5px;
  min-width: 0;
`;

export const Primary = styled.span`
  color: var(--bank-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const RowLink = styled(Link)`
  color: var(--bank-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
  text-decoration: none;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
  }

  &:focus-visible {
    outline: 3px solid var(--bank-violet-soft);
    outline-offset: -3px;
  }
`;

export const Secondary = styled.span`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Inline = styled.span`
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
`;

export const Owner = styled.span`
  position: relative;
  z-index: 1;
  display: inline-flex;
  gap: 10px;
  align-items: center;
  color: var(--bank-text);
  font-size: 13px;
  line-height: 16px;
`;

export const OwnerAvatar = styled.span<{ $me?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: ${({ $me }) => ($me ? "var(--bank-violet)" : "#e4e6f0")};
  color: ${({ $me }) => ($me ? "#fff" : "var(--bank-ink)")};
  font-size: 11px;
  font-weight: 700;
`;

export const Meter = styled.span`
  display: block;
  width: 96px;
  height: 5px;
  overflow: hidden;
  border-radius: 3px;
  background: #e6e7ef;
`;

export const MeterFill = styled.span<{ $ratio: number }>`
  display: block;
  width: ${({ $ratio }) => Math.min(100, Math.max(4, $ratio * 100))}%;
  height: 100%;
  border-radius: inherit;
  background: ${({ $ratio }) =>
    $ratio >= 1 ? "var(--bank-red)" : $ratio >= 0.6 ? "#e0a21a" : "var(--bank-green)"};
`;

export const ClaimButton = styled.button`
  position: relative;
  z-index: 1;
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid var(--bank-ink);
  border-radius: 9px;
  background: var(--bank-card);
  color: var(--bank-ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:disabled {
    opacity: 0.6;
    cursor: progress;
  }

  &:hover:not(:disabled) {
    background: var(--bank-ink);
    color: #fff;
  }
`;

export const Cards = styled.ul`
  display: none;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (width <= 960px) {
    display: grid;
  }
`;

export const CardItem = styled.li<{ $alert?: boolean }>`
  position: relative;
  display: grid;
  gap: 12px;
  padding: 16px;
  box-shadow: ${({ $alert }) => ($alert ? "inset 3px 0 0 var(--bank-red)" : "none")};

  & + & {
    border-top: 1px solid var(--bank-line);
  }
`;

export const CardTop = styled.div`
  display: flex;
  gap: 12px;
  align-items: baseline;
  justify-content: space-between;
`;

export const CardMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  align-items: center;
`;

export const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid var(--bank-line);
  background: #fafaff;
  color: var(--bank-muted);
  font-size: 13px;
`;

export const Pager = styled.div`
  display: inline-flex;
  gap: 8px;
  align-items: center;
`;

export const ErrorBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  padding: 18px 20px;
  color: var(--bank-red);
  font-size: 14px;
`;
