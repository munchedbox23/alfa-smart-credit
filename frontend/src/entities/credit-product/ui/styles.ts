import styled from "styled-components";

export const Card = styled.article`
  position: relative;
  display: flex;
  min-height: 248px;
  flex-direction: column;
  align-items: flex-start;
  padding: 28px;
  overflow: hidden;
  border-radius: 24px;
  background: var(--color-light-neutral-100);

  > h3 {
    max-width: calc(100% - 130px);
    margin: 0;
    font-size: 28px;
    line-height: 1.18;
    letter-spacing: -0.025em;
  }

  > button,
  > a {
    margin-top: 20px;
  }

  @media (width <= 1180px) {
    > h3 {
      max-width: calc(100% - 105px);
    }
  }

  @media (width <= 520px) {
    min-height: 285px;
    padding: 22px;

    > h3 {
      max-width: calc(100% - 90px);
      font-size: 23px;
    }
  }
`;

export const Illustration = styled.div`
  position: absolute;
  top: 14px;
  right: 24px;
  width: 130px;
  height: 105px;

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  @media (width <= 1180px) {
    right: 14px;
    width: 110px;
  }

  @media (width <= 520px) {
    right: 10px;
    width: 96px;
  }
`;

export const Description = styled.p`
  max-width: calc(100% - 125px);
  min-height: 44px;
  margin: 8px 0 16px;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 1.4;

  @media (width <= 1180px) {
    max-width: calc(100% - 105px);
  }

  @media (width <= 520px) {
    max-width: calc(100% - 85px);
    font-size: 14px;
  }
`;

export const Facts = styled.div`
  display: grid;
  width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: auto;

  @media (width <= 520px) {
    gap: 8px;
  }
`;

export const FactLabel = styled.small`
  display: block;
  margin-bottom: 7px;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 16px;
`;

export const FactValue = styled.strong`
  font-size: 24px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;

  @media (width <= 1180px) {
    font-size: 20px;
  }

  @media (width <= 520px) {
    font-size: 16px;
  }
`;
