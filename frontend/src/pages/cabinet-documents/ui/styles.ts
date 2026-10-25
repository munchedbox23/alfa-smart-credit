import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Group = styled(Surface)`
  display: grid;
  gap: 20px;
  padding: 24px;
`;

export const GroupHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  align-items: center;
  justify-content: space-between;
`;

export const GroupTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const GroupMeta = styled.p`
  margin-top: 6px;
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const Empty = styled(Surface)`
  display: grid;
  gap: 14px;
  justify-items: start;
  padding: 24px;
`;

export const RowText = styled.span`
  display: grid;
  gap: 4px;
`;

export const Hint = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  padding: 12px 16px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;
`;
