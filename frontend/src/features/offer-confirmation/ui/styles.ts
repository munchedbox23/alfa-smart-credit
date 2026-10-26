import styled from "styled-components";

import { Surface } from "@shared/ui";

export const HandOffBox = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);
`;

export const LockIcon = styled.span`
  display: inline-flex;
  color: var(--cabinet-accent);
`;

export const HandOffTitle = styled.h2`
  color: var(--cabinet-ink);
  font-size: 23px;
  font-weight: 700;
  line-height: 31px;
`;

export const Paragraphs = styled.div`
  display: grid;
  gap: 24px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 24px;
`;

export const Alert = styled.p`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-accent-soft);
  color: var(--cabinet-accent);
  font-size: 13px;
  line-height: 16px;
`;

export const SigningBox = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
`;

export const Headline = styled.h2`
  color: var(--cabinet-text);
  font-size: 26px;
  font-weight: 700;
  line-height: 31px;

  @media (width <= 767px) {
    font-size: 21px;
    line-height: 26px;
  }
`;

export const Payment = styled.p`
  color: var(--cabinet-muted);
  font-size: 16px;
  line-height: 19px;
`;

export const Differs = styled.p`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-tone-sand);
  color: var(--cabinet-warning);
  font-size: 13px;
  line-height: 16px;
`;

export const DocumentList = styled.ul`
  display: grid;
  gap: 12px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
`;

export const DocumentButton = styled.button`
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 46px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--cabinet-border);
  }
`;

export const Confirmations = styled.div`
  display: grid;
  gap: 12px;
  margin-top: 12px;
`;

export const SignAction = styled.div`
  margin-top: 20px;
`;

export const SideBox = styled.section`
  display: grid;
  align-content: start;
  gap: 40px;
  min-height: 286px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-peach);
`;

export const SideTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const DocView = styled.div`
  display: grid;
  gap: 12px;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 20px;
`;

export const DocRow = styled.div`
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  gap: 12px;

  & > :first-child {
    color: var(--cabinet-muted);
  }

  @media (width <= 600px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }
`;

export const Prototype = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const ScheduleScroll = styled.div`
  max-height: 320px;
  overflow: auto;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
`;

export const Schedule = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  font-variant-numeric: tabular-nums;

  th,
  td {
    padding: 8px 12px;
    text-align: right;
    white-space: nowrap;
  }

  th {
    position: sticky;
    top: 0;
    background: var(--cabinet-bg);
    color: var(--cabinet-muted);
    font-weight: 400;
  }

  tbody tr + tr td {
    border-top: 1px solid var(--cabinet-border);
  }

  th:first-child,
  td:first-child {
    text-align: left;
  }
`;

export const ComparisonBox = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 21px;
  min-height: 394px;
  padding: 24px;
`;

export const ComparisonTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 24px;
  font-weight: 700;
  line-height: 29px;
`;

export const Table = styled.div`
  display: grid;
  gap: 8px;
`;

export const TableRow = styled.div<{ $highlight?: boolean; $head?: boolean }>`
  display: grid;
  grid-template-columns: 196px 250px minmax(0, 1fr);
  align-items: center;
  min-height: 46px;
  margin-inline: -8px;
  padding-inline: 8px;
  border-radius: var(--cabinet-radius-control);
  background: ${({ $highlight }) => ($highlight ? "var(--cabinet-accent-soft)" : "transparent")};
  font-size: ${({ $head }) => ($head ? "14px" : "14px")};
  line-height: 17px;

  & > :first-child {
    color: var(--cabinet-muted);
    font-size: 13px;
  }

  & > :nth-child(2) {
    color: var(--cabinet-muted);
  }

  & > :nth-child(3) {
    color: var(--cabinet-text);
    font-weight: 700;
  }

  @media (width <= 600px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
    font-size: 13px;
  }
`;

export const WhyBox = styled.section`
  display: grid;
  gap: 8px;
  padding: 16px 18px;
  border-radius: 16px;
  background: var(--cabinet-tone-lilac);
`;

export const WhyTitle = styled.h3`
  color: var(--cabinet-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
`;

export const WhyText = styled.p`
  color: var(--cabinet-ink);
  font-size: 14px;
  line-height: 22px;
  white-space: pre-line;
`;

export const WhySource = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 16px;
`;
