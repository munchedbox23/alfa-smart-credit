import styled from "styled-components";

import { Surface } from "@shared/ui";

export const CompanyBox = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 20px 24px 24px;
`;

export const CompanyName = styled.h2`
  color: var(--cabinet-text);
  font-size: 24px;
  font-weight: 700;
  line-height: 29px;
`;

export const Facts = styled.dl`
  display: grid;
  gap: 18px;
  margin: 0;
`;

export const Fact = styled.div`
  display: grid;
  grid-template-columns: 298px minmax(0, 1fr);
  gap: 16px;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
`;

export const FactLabel = styled.dt`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const FactValue = styled.dd`
  margin: 0;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;
`;

export const FinanceBox = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 22px;
  padding: 24px;
`;

export const FinanceTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
`;

export const FinanceLines = styled.div`
  display: grid;
  gap: 4px;
`;

export const Line = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 22px;
`;

export const Strong = styled.p`
  color: var(--cabinet-text);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
`;

export const AccessBox = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px 24px 28px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);
`;

export const AccessTitle = styled.h2`
  color: var(--cabinet-ink);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
`;

export const Person = styled.div`
  display: grid;
  gap: 4px;
  color: var(--cabinet-ink);
  font-size: 16px;
  line-height: 20px;
`;

export const Rights = styled.ul`
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Right = styled.li<{ $allowed: boolean }>`
  display: flex;
  gap: 8px;
  color: ${({ $allowed }) => ($allowed ? "var(--cabinet-ink)" : "var(--cabinet-muted)")};
  font-size: 13px;
  line-height: 19px;
`;

export const AccessNote = styled.p`
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 20px;
`;
