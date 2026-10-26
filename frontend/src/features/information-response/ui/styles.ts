import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Card = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 24px;
  min-height: 500px;
  padding: 22px 24px 24px;
`;

export const Message = styled.p`
  max-width: 560px;
  margin-bottom: 20px;
  color: var(--cabinet-text);
  font-size: 19px;
  font-weight: 700;
  line-height: 29px;
`;

export const Fields = styled.div`
  display: grid;
  gap: 20px;
`;

export const Alert = styled.p`
  padding: 14px 16px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-accent-soft);
  color: var(--cabinet-accent);
  font-size: 14px;
  line-height: 17px;
`;

export const CoverageError = styled.p`
  color: var(--cabinet-accent);
  font-size: 12px;
  line-height: 15px;
`;
