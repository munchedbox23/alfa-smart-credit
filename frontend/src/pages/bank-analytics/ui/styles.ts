import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: flex-end;
  justify-content: space-between;
`;

export const HeadText = styled.div`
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
  }
`;

export const Lead = styled.p`
  color: var(--bank-muted);
  font-size: 15px;
  line-height: 22px;
`;

export const Periods = styled.div`
  display: inline-flex;
  gap: 8px;
`;

export const Kpis = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;

  @media (width <= 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width <= 520px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Kpi = styled.div<{ $tone: "violet" | "green" | "blue" | "amber" | "red" }>`
  position: relative;
  display: grid;
  gap: 6px;
  padding: 20px;
  overflow: hidden;
  border: 1px solid var(--bank-line);
  border-radius: var(--bank-radius-lg);
  background: var(--bank-card);
  box-shadow: var(--bank-shadow);

  &::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    background: ${({ $tone }) => `var(--bank-${$tone})`};
  }
`;

export const KpiLabel = styled.span`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const KpiValue = styled.span`
  color: var(--bank-ink);
  font-size: 30px;
  font-weight: 700;
  line-height: 36px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
`;

export const KpiNote = styled.span`
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 20px;
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Stack = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const BarList = styled.ul`
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const BarItem = styled.li`
  display: grid;
  gap: 8px;
`;

export const BarHead = styled.div`
  display: flex;
  gap: 12px;
  align-items: baseline;
  justify-content: space-between;
  color: var(--bank-text);
  font-size: 14px;
  line-height: 18px;

  strong {
    color: var(--bank-ink);
    font-variant-numeric: tabular-nums;
  }

  span {
    color: var(--bank-muted);
    font-size: 12px;
  }
`;

export const Track = styled.div`
  height: 12px;
  overflow: hidden;
  border-radius: 6px;
  background: #eceef5;
`;

export const Fill = styled.span<{ $ratio: number; $tone?: string }>`
  display: block;
  width: ${({ $ratio }) => Math.min(100, Math.max(0, $ratio * 100))}%;
  min-width: ${({ $ratio }) => ($ratio > 0 ? "6px" : "0")};
  height: 100%;
  border-radius: inherit;
  background: ${({ $tone }) => $tone ?? "linear-gradient(90deg, #8c73e7, #6a4fd6)"};
`;

export const Muted = styled.p`
  color: var(--bank-muted);
  font-size: 14px;
  line-height: 21px;
`;

export const Pairs = styled.dl`
  display: grid;
  gap: 12px;
  margin: 0;
`;

export const Pair = styled.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
  font-size: 14px;
  line-height: 18px;

  dt {
    color: var(--bank-text);
  }

  dd {
    margin: 0;
    color: var(--bank-ink);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
`;
