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

export const Main = styled.div`
  display: grid;
  gap: 36px;
  min-width: 0;
`;

export const Aside = styled.aside`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const FormCard = styled(Surface)<{ $minHeight: number }>`
  display: grid;
  align-content: start;
  gap: 20px;
  min-height: ${({ $minHeight }) => $minHeight}px;
  padding: 24px;

  @media (width <= 1100px) {
    min-height: 0;
  }
`;

export const FieldRow = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 32px;
  align-items: start;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const FieldNote = styled.p`
  align-self: center;
  padding-top: 26px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 22px;

  @media (width <= 767px) {
    padding-top: 0;
  }
`;

export const Note = styled.p`
  max-width: 480px;
  color: var(--cabinet-muted);
  font-size: 15px;
  line-height: 25px;
`;

export const InlineNote = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: space-between;

  & > * {
    min-width: 0;
  }
`;

export const ActionSlot = styled.div<{ $width: number }>`
  width: ${({ $width }) => $width}px;
  max-width: 100%;

  @media (width <= 767px) {
    width: 100%;
  }
`;

export const Alert = styled.p`
  padding: 14px 16px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-accent-soft);
  color: var(--cabinet-accent);
  font-size: 14px;
  line-height: 17px;
`;

export const CalculationCard = styled.section`
  display: grid;
  align-content: start;
  gap: 16px;
  min-height: 282px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-peach);

  @media (width <= 1100px) {
    min-height: 0;
  }
`;

export const CardTitle = styled.h2`
  color: var(--cabinet-text);
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
`;

export const Payment = styled.p`
  margin-top: 14px;
  color: var(--cabinet-text);
  font-size: 34px;
  font-weight: 700;
  line-height: 41px;
`;

export const Caption = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Disclaimer = styled.div`
  display: grid;
  gap: 5px;
  max-width: 200px;
  margin-top: 13px;
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const ProductCard = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  min-height: 342px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-lilac);

  @media (width <= 1100px) {
    min-height: 0;
  }
`;

export const ProductTitle = styled.h2`
  color: var(--cabinet-ink);
  font-size: 25px;
  font-weight: 700;
  line-height: 30px;
`;

export const ProductNotes = styled.div`
  display: grid;
  gap: 24px;
  margin-top: 28px;
`;

export const ProductNote = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 24px;
`;

export const KnownCard = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 24px;
`;

export const KnownName = styled.h3`
  color: var(--cabinet-text);
  font-size: 19px;
  font-weight: 700;
  line-height: 23px;
`;

export const KnownText = styled.div`
  display: grid;
  max-width: 260px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 21px;
`;

export const InfoCard = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-mint);
`;

export const InfoLines = styled.div`
  display: grid;
  gap: 24px;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 23px;
`;

export const NextCard = styled.section`
  display: grid;
  align-content: start;
  gap: 24px;
  padding: 24px;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-tone-peach);
`;

export const NextList = styled.ol`
  display: grid;
  margin: 0;
  padding: 0;
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 25px;
  list-style: none;
`;

export const Summary = styled.dl`
  display: grid;
  gap: 27px;
  margin: 0;
`;

export const SummaryRow = styled.div`
  display: grid;
  grid-template-columns: 176px minmax(0, 1fr);
  gap: 16px;

  @media (width <= 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
`;

export const SummaryLabel = styled.dt`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const SummaryValue = styled.dd`
  margin: 0;
  color: var(--cabinet-text);
  font-size: 14px;
  line-height: 17px;
`;

export const Footnote = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const ReviewCard = styled(Surface)`
  display: grid;
  gap: 36px;
  padding: 24px;
`;
