import styled from "styled-components";

export const Logo = styled.span`
  display: inline-flex;
  gap: 12px;
  align-items: center;
`;

export const Letter = styled.span`
  display: inline-block;
  padding-bottom: 3px;
  border-bottom: 5px solid var(--color-light-status-negative);
  color: var(--color-light-status-negative);
  font-size: 42px;
  font-weight: 700;
  line-height: 0.82;
`;

export const Name = styled.span`
  display: inline-flex;
  flex-direction: column;
  color: var(--color-light-text-primary);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.15;
`;

export const Caption = styled.small`
  margin-top: 2px;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  font-weight: 400;
`;
