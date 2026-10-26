import { Link } from "react-router-dom";
import styled from "styled-components";

export const Page = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-family: Inter, var(--font-family);
`;

export const Top = styled.header`
  display: flex;
  align-items: center;
  height: var(--cabinet-header-height);
  padding-inline: 32px;
  border-bottom: 1px solid var(--cabinet-border);
  background: var(--cabinet-surface);

  @media (width <= 767px) {
    padding-inline: 16px;
  }
`;

export const Main = styled.main`
  display: grid;
  flex: 1;
  place-items: center;
  padding: 40px 16px 56px;
`;

export const Card = styled.section`
  display: grid;
  gap: 24px;
  width: min(560px, 100%);
  padding: 32px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-surface);

  @media (width <= 767px) {
    padding: 24px 20px;
  }
`;

export const Eyebrow = styled.p`
  color: var(--cabinet-accent);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
`;

export const Title = styled.h1`
  color: var(--cabinet-text);
  font-size: 26px;
  font-weight: 700;
  line-height: 31px;

  @media (width <= 767px) {
    font-size: 22px;
    line-height: 27px;
  }
`;

export const Summary = styled.dl`
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 20px;
  border-radius: 18px;
  background: var(--cabinet-tone-lilac);
`;

export const SummaryRow = styled.div`
  display: grid;
  gap: 4px;
`;

export const SummaryLabel = styled.dt`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const SummaryValue = styled.dd`
  margin: 0;
  color: var(--cabinet-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 19px;
`;

export const Chips = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
`;

export const Hint = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 16px;
`;

export const Consent = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  color: var(--cabinet-text);
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;

  input {
    flex: none;
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--cabinet-accent);
  }
`;

export const LegalLink = styled(Link)`
  color: var(--cabinet-link);
`;

export const ErrorBox = styled.p`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-tone-peach);
  color: var(--cabinet-accent);
  font-size: 13px;
  line-height: 18px;
`;

export const Muted = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 21px;
`;
