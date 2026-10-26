import { Link } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const Back = styled(Link)`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  width: max-content;
  color: var(--bank-muted);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
  text-decoration: none;

  &:hover {
    color: var(--bank-ink);
  }
`;

export const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 392px;
  gap: 20px;
  align-items: start;

  @media (width <= 1240px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Column = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const Head = styled.header`
  display: grid;
  gap: 24px;
  padding: 28px 28px 24px;
  border: 1px solid var(--bank-line);
  border-radius: var(--bank-radius-lg);
  background:
    radial-gradient(60% 120% at 100% 0%, rgb(106 79 214 / 9%), transparent 70%), var(--bank-card);
  box-shadow: var(--bank-shadow);

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const HeadTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: flex-start;
  justify-content: space-between;
`;

export const HeadText = styled.div`
  display: grid;
  gap: 8px;
  min-width: 0;
`;

export const Eyebrow = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Title = styled.h1`
  color: var(--bank-ink);
  font-size: 28px;
  font-weight: 700;
  line-height: 34px;
  overflow-wrap: anywhere;

  @media (width <= 767px) {
    font-size: 23px;
    line-height: 29px;
  }
`;

export const Summary = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  color: var(--bank-text);
  font-size: 15px;
  line-height: 20px;
`;

export const SummaryStrong = styled.span`
  font-weight: 700;
`;

export const HeadSide = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
`;

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgb(106 79 214 / 45%); }
  100% { box-shadow: 0 0 0 10px rgb(106 79 214 / 0%); }
`;

export const Steps = styled.ol`
  display: grid;
  grid-template-columns: repeat(7, minmax(92px, 1fr));
  gap: 0;
  margin: 0;
  padding: 4px 0 0;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
`;

export const Step = styled.li<{ $state: string }>`
  position: relative;
  display: grid;
  gap: 4px;
  justify-items: center;
  padding-inline: 4px;
  text-align: center;

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    top: 15px;
    left: calc(50% + 20px);
    width: calc(100% - 40px);
    height: 2px;
    background: ${({ $state }) => ($state === "done" ? "var(--bank-green)" : "var(--bank-line-strong)")};
    opacity: ${({ $state }) => ($state === "skipped" ? 0.4 : 1)};
  }
`;

export const StepDot = styled.span<{ $state: string }>`
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 2px solid var(--bank-line-strong);
  border-radius: 50%;
  background: var(--bank-card);
  color: var(--bank-muted);

  ${({ $state }) =>
    $state === "done" &&
    css`
      border-color: var(--bank-green);
      background: var(--bank-green);
      color: #fff;
    `}

  ${({ $state }) =>
    $state === "current" &&
    css`
      border-color: var(--bank-violet);
      background: var(--bank-violet-soft);
      color: var(--bank-violet);
      animation: ${pulse} 1.6s ease-out infinite;
    `}

  ${({ $state }) =>
    $state === "failed" &&
    css`
      border-color: var(--bank-red);
      background: var(--bank-red);
      color: #fff;
    `}

  ${({ $state }) =>
    $state === "skipped" &&
    css`
      border-style: dashed;
      opacity: 0.55;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const StepTitle = styled.span<{ $state: string }>`
  color: ${({ $state }) => ($state === "pending" || $state === "skipped" ? "var(--bank-muted)" : "var(--bank-ink)")};
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
`;

export const StepCaption = styled.span`
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Notice = styled.div<{ $tone?: "red" | "amber" | "violet" | "neutral" }>`
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-radius: var(--bank-radius-md);
  background: ${({ $tone = "neutral" }) =>
    $tone === "red"
      ? "var(--bank-red-soft)"
      : $tone === "amber"
        ? "var(--bank-amber-soft)"
        : $tone === "violet"
          ? "var(--bank-violet-soft)"
          : "#f1f2f8"};
  color: ${({ $tone = "neutral" }) =>
    $tone === "red"
      ? "var(--bank-red)"
      : $tone === "amber"
        ? "var(--bank-amber)"
        : $tone === "violet"
          ? "var(--bank-violet)"
          : "var(--bank-text)"};
  font-size: 14px;
  line-height: 20px;
`;

export const Hero = styled.div<{ $tone: "green" | "violet" | "red" | "amber" }>`
  display: grid;
  gap: 18px;
  padding: 22px 24px;
  border-radius: var(--bank-radius-md);
  background: ${({ $tone }) => `var(--bank-${$tone}-soft)`};

  @media (width <= 767px) {
    padding: 16px;
  }
`;

export const HeroTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  justify-content: space-between;
`;

export const HeroLabel = styled.span`
  color: var(--bank-muted);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
`;

export const Verdict = styled.p`
  color: var(--bank-ink);
  font-size: 20px;
  font-weight: 700;
  line-height: 27px;
`;

export const Notes = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  color: var(--bank-text);
  font-size: 14px;
  line-height: 20px;
  list-style: none;
`;

export const Tiles = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;

  @media (width <= 767px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Tile = styled.div`
  display: grid;
  gap: 4px;
  padding: 12px 14px;
  border-radius: var(--bank-radius-sm);
  background: rgb(255 255 255 / 78%);
`;

export const TileLabel = styled.dt`
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const TileValue = styled.dd`
  margin: 0;
  color: var(--bank-ink);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
`;

export const Foot = styled.p`
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const List = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Item = styled.li`
  display: grid;
  gap: 8px;
  padding: 16px 0;
  border-top: 1px solid var(--bank-line);

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const ItemHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
`;

export const ItemTitle = styled.p`
  color: var(--bank-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 19px;
`;

export const ItemText = styled.p`
  color: var(--bank-text);
  font-size: 14px;
  line-height: 21px;
`;

export const Details = styled.details`
  summary {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--bank-violet);
    font-size: 13px;
    font-weight: 700;
    line-height: 16px;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    content: "";
    width: 6px;
    height: 6px;
    border-right: 2px solid currentcolor;
    border-bottom: 2px solid currentcolor;
    transform: rotate(45deg) translateY(-2px);
    transition: transform 0.15s ease;
  }

  &[open] summary::after {
    transform: rotate(225deg);
  }

  ol {
    display: grid;
    gap: 6px;
    margin: 10px 0 0;
    padding: 12px 16px 12px 32px;
    border-radius: var(--bank-radius-sm);
    background: #f6f6fb;
    color: var(--bank-text);
    font-size: 13px;
    line-height: 19px;
  }
`;

export const Rows = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 16px;
  align-items: start;
  padding: 14px 0;
  border-top: 1px solid var(--bank-line);

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const RowText = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;
`;

export const RowTitle = styled.p`
  color: var(--bank-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const Muted = styled.p`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 19px;
`;

export const Facts = styled.dl`
  display: grid;
  gap: 12px;
  margin: 0;
`;

export const Fact = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 12px;
  font-size: 14px;
  line-height: 19px;

  dt {
    color: var(--bank-muted);
  }

  dd {
    margin: 0;
    color: var(--bank-ink);
    font-weight: 700;
    overflow-wrap: anywhere;
  }
`;

export const Bars = styled.div`
  display: grid;
  gap: 18px;
`;

export const BarRow = styled.div`
  display: grid;
  gap: 8px;
`;

export const BarLabel = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: baseline;
  justify-content: space-between;
  color: var(--bank-text);
  font-size: 13px;
  line-height: 16px;
`;

export const BarTrack = styled.div`
  display: grid;
  gap: 4px;
`;

export const Bar = styled.span<{ $ratio: number; $tone: "bank" | "client" }>`
  position: relative;
  display: block;
  width: ${({ $ratio }) => Math.max(2, Math.min(100, $ratio * 100))}%;
  height: 10px;
  border-radius: 5px;
  background: ${({ $tone }) => ($tone === "bank" ? "var(--bank-violet)" : "#e0a21a")};
`;

export const Legend = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 15px;

  span {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }

  span::before {
    content: "";
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: var(--swatch);
  }
`;

export const Gauge = styled.div`
  display: grid;
  gap: 10px;
  padding: 16px;
  border-radius: var(--bank-radius-md);
  background: #f6f6fb;
`;

export const GaugeTrack = styled.div<{ $split: number }>`
  position: relative;
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(
    90deg,
    #f2c1bd 0 ${({ $split }) => $split * 100}%,
    #cbe9d6 ${({ $split }) => $split * 100}% 100%
  );
`;

export const GaugeFill = styled.span<{ $ratio: number; $ok: boolean }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $ratio }) => Math.min(100, Math.max(3, $ratio * 100))}%;
  border-radius: inherit;
  background: ${({ $ok }) => ($ok ? "var(--bank-green)" : "var(--bank-red)")};
  opacity: 0.9;
`;

export const GaugeMark = styled.span<{ $at: number }>`
  position: absolute;
  top: -5px;
  bottom: -5px;
  left: ${({ $at }) => $at * 100}%;
  width: 2px;
  background: var(--bank-ink);
`;

export const GaugeText = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  justify-content: space-between;
  color: var(--bank-text);
  font-size: 13px;
  line-height: 16px;
`;

export const Timeline = styled.ol`
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const TimelineItem = styled.li`
  position: relative;
  display: grid;
  gap: 3px;
  padding: 0 0 18px 24px;

  &::before {
    content: "";
    position: absolute;
    top: 6px;
    left: 0;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--bank-violet);
  }

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    top: 18px;
    bottom: 0;
    left: 4px;
    width: 2px;
    background: var(--bank-line);
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const TimelineTitle = styled.p`
  color: var(--bank-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const TimelineMeta = styled.p`
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const LinkButton = styled.button`
  padding: 0;
  border: 0;
  background: none;
  color: var(--bank-violet);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

export const FormGrid = styled.form`
  display: grid;
  gap: 18px;
`;

export const FormRow = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (width <= 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ChoiceList = styled.fieldset`
  display: grid;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`;

export const ChoiceLegend = styled.legend`
  margin-bottom: 10px;
  padding: 0;
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Choice = styled.label<{ $checked: boolean }>`
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid
    ${({ $checked }) => ($checked ? "var(--bank-violet)" : "var(--bank-line-strong)")};
  border-radius: var(--bank-radius-md);
  background: ${({ $checked }) => ($checked ? "var(--bank-violet-soft)" : "var(--bank-card)")};
  cursor: pointer;

  input {
    width: 18px;
    height: 18px;
    margin: 1px 0 0;
    accent-color: var(--bank-violet);
  }
`;

export const ChoiceText = styled.span`
  display: grid;
  gap: 2px;
  color: var(--bank-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;

  small {
    color: var(--bank-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 15px;
  }
`;

export const OptionChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const ErrorText = styled.p`
  padding: 12px 14px;
  border-radius: var(--bank-radius-sm);
  background: var(--bank-red-soft);
  color: var(--bank-red);
  font-size: 13px;
  line-height: 18px;
`;

export const Inline = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;

export const Quote = styled.blockquote`
  margin: 0;
  padding: 12px 16px;
  border-left: 3px solid var(--bank-violet);
  background: #f6f6fb;
  color: var(--bank-text);
  font-size: 14px;
  line-height: 21px;
  white-space: pre-line;
`;

export const ModelScore = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px 20px;
  align-items: center;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ModelPercent = styled.p`
  color: var(--bank-ink);
  font-size: 40px;
  font-weight: 700;
  line-height: 44px;
  font-variant-numeric: tabular-nums;
`;

export const ModelScale = styled.div`
  position: relative;
  display: grid;
  grid-template-columns: 50fr 20fr 30fr;
  gap: 2px;
  height: 8px;
  margin: 10px 0 18px;

  & > span {
    border-radius: 4px;
  }

  & > span:nth-child(1) {
    background: var(--bank-red-soft);
  }

  & > span:nth-child(2) {
    background: var(--bank-amber-soft);
  }

  & > span:nth-child(3) {
    background: var(--bank-green-soft);
  }
`;

export const ModelMarker = styled.span`
  position: absolute;
  top: -5px;
  width: 4px;
  height: 18px;
  border-radius: 2px;
  background: var(--bank-ink);
  transform: translateX(-2px);
`;

export const ModelLegend = styled.p`
  display: flex;
  justify-content: space-between;
  color: var(--bank-muted);
  font-size: 11px;
  line-height: 14px;
`;
