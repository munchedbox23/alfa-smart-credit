import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const ContextCard = styled.section`
  display: grid;
  align-content: center;
  gap: 14px;
  min-height: 96px;
  padding: 18px 24px 20px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-mint);
`;

export const ContextTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const ContextText = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Cards = styled.ul`
  display: grid;
  grid-template-columns: repeat(var(--offer-columns), minmax(0, 1fr));
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (width <= 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Card = styled.li<{ $background: string }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  min-height: 344px;
  padding: 20px 24px 24px;
  border-radius: var(--cabinet-radius-card);
  background: ${({ $background }) => $background};
`;

export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Name = styled.h3`
  margin-top: 21px;
  color: var(--cabinet-text);
  font-size: 26px;
  font-weight: 700;
  line-height: 31px;
`;

export const Amount = styled.p`
  margin-top: 19px;
  color: var(--cabinet-text);
  font-size: 35px;
  font-weight: 700;
  line-height: 42px;

  @media (width <= 767px) {
    font-size: 30px;
  }
`;

export const Terms = styled.p`
  margin-top: 8px;
  color: var(--cabinet-text);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
`;

export const Reason = styled.p`
  max-width: 240px;
  margin-top: 22px;
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 23px;
`;

export const CardAction = styled.div`
  width: 100%;
  margin-top: auto;
  padding-top: 18px;
`;

export const Footer = styled.div`
  display: grid;
  gap: 38px;
  padding-top: 16px;
`;

export const Footnote = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;
