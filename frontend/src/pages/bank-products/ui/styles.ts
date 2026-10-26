import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Head = styled.div`
  display: grid;
  gap: 6px;
  max-width: 720px;
`;

export const Title = styled.h1`
  color: var(--bank-ink);
  font-size: 30px;
  font-weight: 700;
  line-height: 36px;

  @media (width <= 767px) {
    font-size: 26px;
  }
`;

export const Lead = styled.p`
  color: var(--bank-muted);
  font-size: 15px;
  line-height: 22px;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Top = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
`;

export const Name = styled.h2`
  color: var(--bank-ink);
  font-size: 19px;
  font-weight: 700;
  line-height: 24px;
`;

export const Description = styled.p`
  color: var(--bank-text);
  font-size: 14px;
  line-height: 21px;
`;

export const Specs = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;

  @media (width <= 520px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Spec = styled.div`
  display: grid;
  gap: 4px;
  padding: 12px 14px;
  border-radius: var(--bank-radius-sm);
  background: #f6f6fb;

  dt {
    color: var(--bank-muted);
    font-size: 12px;
    line-height: 15px;
  }

  dd {
    margin: 0;
    color: var(--bank-ink);
    font-size: 14px;
    font-weight: 700;
    line-height: 19px;
    font-variant-numeric: tabular-nums;
  }
`;

export const Chips = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const Versions = styled.ol`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const VersionItem = styled.li`
  display: grid;
  gap: 4px;
  padding: 14px 0;
  border-top: 1px solid var(--bank-line);
  color: var(--bank-text);
  font-size: 13px;
  line-height: 19px;

  strong {
    color: var(--bank-ink);
    font-size: 14px;
  }
`;

export const Muted = styled.p`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 19px;
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
`;

export const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (width <= 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const TermsLegend = styled.legend`
  margin-bottom: 10px;
  padding: 0;
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const TermsSet = styled.fieldset`
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`;

export const ErrorText = styled.p`
  padding: 12px 14px;
  border-radius: var(--bank-radius-sm);
  background: var(--bank-red-soft);
  color: var(--bank-red);
  font-size: 13px;
  line-height: 18px;
`;
