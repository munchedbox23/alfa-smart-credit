import styled from "styled-components";

export const List = styled.ul`
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px 246px;
  gap: 24px;
  align-items: center;
  min-height: 116px;
  padding: 20px 28px 20px 24px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-surface);

  @media (width <= 960px) {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 16px;
    padding: 20px;
  }
`;

export const Info = styled.div`
  display: grid;
  align-self: center;
  gap: 8px;
  min-width: 0;

  @media (width <= 960px) {
    grid-column: 1 / -1;
    gap: 10px;
  }
`;

export const Title = styled.h3`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const Summary = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const StatusSlot = styled.div`
  display: flex;
  align-items: center;
  min-width: 0;
`;

export const ActionSlot = styled.div`
  @media (width <= 960px) {
    justify-self: end;
  }
`;
