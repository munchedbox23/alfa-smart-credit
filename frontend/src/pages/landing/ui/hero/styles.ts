import { Typography } from "@alfalab/core-components-typography";
import styled from "styled-components";

export const Hero = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 714fr) minmax(440px, 534fr);
  gap: 64px;
  align-items: center;
  padding-block: 56px 32px;

  @media (width <= 1180px) {
    grid-template-columns: minmax(0, 1fr) minmax(380px, 0.85fr);
    gap: 32px;
  }

  @media (width <= 820px) {
    grid-template-columns: 1fr;
    padding-top: 40px;
  }
`;

export const HeroContent = styled.div`
  min-width: 0;
`;

export const Eyebrow = styled.p`
  margin: 0 0 27px;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 16px;
  letter-spacing: 0.025em;
  text-transform: uppercase;
`;

export const HeroTitle = styled(Typography.Title)`
  margin: 0;
  font-size: clamp(52px, 4.45vw, 64px);
  line-height: 1.16;
  letter-spacing: -0.045em;

  @media (width <= 1180px) {
    font-size: clamp(48px, 5.2vw, 60px);
  }

  @media (width <= 520px) {
    font-size: clamp(42px, 13vw, 56px);
    line-height: 1.02;
  }
`;

export const HeroAccent = styled.em`
  color: var(--color-light-text-negative);
  font-style: normal;
`;

export const HeroLead = styled.p`
  margin: 34px 0 42px;
  color: var(--color-light-text-secondary);
  font-size: 20px;
  line-height: 1.5;

  @media (width <= 520px) {
    margin-block: 28px;
    font-size: 17px;

    br {
      display: none;
    }
  }
`;

export const HeroActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;

  @media (width <= 520px) {
    > * {
      flex: 1 1 100%;
    }
  }
`;

export const HeroArt = styled.div`
  position: relative;
  min-height: 486px;
  overflow: hidden;
  border-radius: 30px;
  background: #faf0ed;

  @media (width <= 1180px) {
    min-height: 430px;
  }

  @media (width <= 820px) {
    min-height: 440px;
  }

  @media (width <= 520px) {
    min-height: 355px;
    border-radius: 24px;
  }
`;

export const HeroArtCaption = styled.span`
  position: absolute;
  z-index: 2;
  top: 34px;
  left: 36px;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 22px;

  @media (width <= 520px) {
    top: 24px;
    left: 22px;
    font-size: 14px;
  }
`;

export const HeroIllustration = styled.div`
  position: absolute;
  top: 62px;
  right: 28px;
  width: min(340px, 68%);

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  @media (width <= 520px) {
    top: 48px;
    right: 4px;
    width: 70%;
  }
`;

export const HeroResult = styled.div`
  position: absolute;
  z-index: 3;
  bottom: 31px;
  left: 36px;
  width: min(333px, calc(100% - 72px));
  padding: 24px;
  border-radius: 20px;
  background: var(--color-light-base-bg-primary);
  box-shadow: 3px 6px 0 #eaddd8;

  @media (width <= 1180px) {
    width: min(300px, calc(100% - 48px));
    bottom: 24px;
    left: 24px;
  }

  @media (width <= 520px) {
    bottom: 18px;
    left: 18px;
    width: calc(100% - 36px);
    padding: 18px;
  }
`;

export const HeroResultLabel = styled.small`
  display: block;
  margin-bottom: 13px;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 16px;
`;

export const HeroResultValue = styled.strong`
  display: block;
  font-size: 40px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.035em;

  @media (width <= 520px) {
    font-size: 32px;
  }
`;

export const HeroResultCaption = styled.p`
  margin: 10px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 1.7;
`;
