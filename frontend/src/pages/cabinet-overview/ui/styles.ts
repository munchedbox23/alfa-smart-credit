import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--cabinet-side-column);
  gap: var(--cabinet-column-gap);
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Stack = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
`;

export const ContextCard = styled.section`
  display: grid;
  align-content: center;
  gap: 14px;
  min-height: 92px;
  padding: 18px 22px 20px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-mint);
`;

export const CardTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 17px;
  font-weight: 700;
  line-height: 21px;
`;

export const Muted = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const SecondaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
`;

export const Footnote = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const LinkRow = styled.div`
  padding-top: 9px;
`;

export const FeaturedBox = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 362px;
  column-gap: 0;
  padding: 20px 22px 16px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-peach);

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 16px;
    padding: 20px;
  }
`;

export const FeaturedMain = styled.div`
  display: grid;
  align-content: start;
  justify-items: start;
  min-width: 0;
`;

export const FeaturedTitle = styled.h2`
  margin-top: 21px;
  color: var(--cabinet-text);
  font-size: 26px;
  font-weight: 700;
  line-height: 31px;

  @media (width <= 767px) {
    font-size: 22px;
    line-height: 27px;
  }
`;

export const FeaturedAmount = styled.p`
  margin-top: 19px;
  color: var(--cabinet-text);
  font-size: 35px;
  font-weight: 700;
  line-height: 42px;

  @media (width <= 767px) {
    font-size: 30px;
  }
`;

export const FeaturedNote = styled.p`
  margin-top: 23px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;

  @media (width <= 767px) {
    margin-top: 12px;
  }
`;

export const FeaturedSide = styled.div`
  display: flex;
  flex-direction: column;
  padding-top: 105px;

  @media (width <= 767px) {
    padding-top: 0;
  }
`;

export const FeaturedTerms = styled.p`
  color: var(--cabinet-text);
  font-size: 16px;
  font-weight: 700;
  line-height: 19px;
`;

export const FeaturedPayment = styled.p`
  margin-top: 17px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const FeaturedAction = styled.div`
  align-self: flex-end;
  width: 318px;
  max-width: 100%;
  margin-top: 11px;
`;

export const SecondaryBox = styled(Surface)`
  display: grid;
  align-content: start;
  padding: 20px 22px;
`;

export const SecondaryName = styled.h3`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const SecondaryAmount = styled.p`
  margin-top: 20px;
  color: var(--cabinet-text);
  font-size: 29px;
  font-weight: 700;
  line-height: 35px;
`;

export const SecondaryTerms = styled.p`
  margin-top: 12px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const SecondaryHint = styled.p`
  margin-top: 18px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const SecondaryLink = styled.div`
  margin-top: 28px;
`;

export const AsideBox = styled.section`
  display: flex;
  flex-direction: column;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);
`;

export const AsideHead = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

export const AsideName = styled.p`
  color: var(--cabinet-ink);
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
`;

export const AsideHeadline = styled.h2`
  margin-top: 26px;
  color: var(--cabinet-ink);
  font-size: 25px;
  font-weight: 700;
  line-height: 34px;
`;

export const AsideText = styled.p`
  max-width: 250px;
  margin-top: 20px;
  color: var(--cabinet-ink);
  font-size: 14px;
  line-height: 24px;
`;

export const AsideAction = styled.div`
  margin-top: 62px;
`;

export const AsideLink = styled.div`
  margin-top: 21px;
`;

export const WhyBox = styled(Surface)`
  display: grid;
  gap: 21px;
  padding: 22px;
`;

export const WhyText = styled.div`
  display: grid;
`;

export const WhyLine = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 22px;
`;

export const AttentionBox = styled.section`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 20px;
  align-items: center;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-sand);

  @media (width <= 767px) {
    grid-template-columns: auto minmax(0, 1fr);

    & > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

export const AttentionIcon = styled.span`
  display: inline-flex;
  align-self: start;
  padding-top: 2px;
  color: var(--cabinet-accent);
`;

export const AttentionText = styled.div`
  display: grid;
  gap: 15px;
  min-width: 0;
`;

export const AttentionTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
`;

export const AttentionDescription = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 17px;
`;

export const AttentionAction = styled.div`
  min-width: 222px;
`;

export const ListHeader = styled.div`
  display: flex;
  justify-content: flex-end;
`;
