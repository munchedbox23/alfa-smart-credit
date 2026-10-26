import styled from "styled-components";

export const FaqList = styled.div`
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);
`;

export const FaqItem = styled.details`
  border-top: 1px solid var(--color-light-neutral-translucent-200);
`;

export const FaqAnswer = styled.p`
  max-width: 760px;
  padding: 0 48px 20px 0;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 1.6;
`;

export const FaqSummary = styled.summary`
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding-block: 22px;
  cursor: pointer;
  font-size: 18px;
  line-height: 1.5;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }

  &::after {
    color: var(--color-light-text-secondary);
    font-size: 26px;
    font-weight: 400;
    content: "+";
  }

  ${FaqItem}[open] &::after {
    content: "−";
  }
`;
