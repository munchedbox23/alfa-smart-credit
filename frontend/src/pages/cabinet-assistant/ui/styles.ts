import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Columns = styled.div`
  display: grid;
  grid-template-columns: 376px minmax(0, 1fr);
  gap: 24px;
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Basis = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-mint);
`;

export const BasisTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
`;

export const Facts = styled.dl`
  display: grid;
  gap: 38px;
  margin: 0;
`;

export const Fact = styled.div`
  display: grid;
  gap: 8px;
`;

export const FactLabel = styled.dt`
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 13px;
`;

export const FactValue = styled.dd`
  margin: 0;
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const BasisNote = styled.p`
  max-width: 170px;
  margin-top: 28px;
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 16px;
`;
