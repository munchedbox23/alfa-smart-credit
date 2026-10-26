import styled from "styled-components";

export const Band = styled.section<{ $compact: boolean }>`
  display: flex;
  align-items: center;
  gap: 20px;
  padding: ${({ $compact }) => ($compact ? "22px 28px 43px 24px" : "24px 28px 48px 24px")};
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);

  @media (width <= 767px) {
    flex-direction: column;
    align-items: stretch;
    padding: 20px;
  }
`;

export const Mark = styled.span`
  display: inline-flex;
  flex: none;
  align-self: flex-start;
`;

export const Text = styled.div<{ $compact: boolean }>`
  display: grid;
  flex: 1;
  gap: ${({ $compact }) => ($compact ? 20 : 21)}px;
  min-width: 0;
`;

export const Title = styled.h2`
  color: var(--cabinet-ink);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Description = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const Action = styled.div`
  flex: none;
  min-width: 246px;

  @media (width <= 767px) {
    min-width: 0;
  }
`;
