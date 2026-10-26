import styled from "styled-components";

export const HighlightGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;

  @media (width <= 820px) {
    grid-template-columns: 1fr;
  }
`;

export const HighlightCard = styled.article<{ $view: "violet" | "peach" }>`
  display: grid;
  min-height: 352px;
  grid-template-rows: 232px 1fr;
  overflow: hidden;
  border-radius: 32px;
  background: ${({ $view }) => ($view === "violet" ? "#f4edff" : "#fff1e2")};

  @media (width <= 820px) {
    min-height: 340px;
  }

  @media (width <= 520px) {
    min-height: 0;
    grid-template-rows: 200px auto;
  }
`;

export const HighlightIllustration = styled.div`
  display: flex;
  min-height: 0;
  align-items: center;
  justify-content: center;
  padding: 8px 24px 0;

  svg {
    display: block;
    width: auto;
    max-width: 100%;
    height: 100%;
    overflow: visible;
  }
`;

export const HighlightContent = styled.div`
  padding: 0 32px 28px;

  h3 {
    margin: 0;
    font-size: 28px;
    line-height: 1.2;
    letter-spacing: -0.025em;
  }

  a {
    margin-top: 4px;
    padding-inline: 0;
    color: var(--color-light-text-negative);
  }

  @media (width <= 520px) {
    padding: 0 22px 24px;

    h3 {
      font-size: 24px;
    }
  }
`;

export const HighlightText = styled.p`
  margin: 12px 0 0;
  font-size: 18px;
  line-height: 1.6;

  @media (width <= 1180px) {
    font-size: 16px;
  }

  @media (width <= 520px) {
    br {
      display: none;
    }
  }
`;
