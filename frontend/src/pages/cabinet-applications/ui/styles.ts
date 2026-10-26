import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Empty = styled.section`
  display: grid;
  gap: 14px;
  justify-items: start;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-surface);
  border: 1px solid var(--cabinet-border);
`;

export const EmptyTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const EmptyText = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;
