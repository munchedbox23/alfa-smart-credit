import { Button } from "@alfalab/core-components-button";
import styled from "styled-components";

export const Header = styled.header`
  width: 100%;
`;

export const HeaderInner = styled.div`
  display: flex;
  min-height: 104px;
  align-items: center;
  gap: 16px;
  width: min(100%, var(--app-content-max-width));
  margin-inline: auto;
  padding: 20px var(--app-page-padding);
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);
`;

export const Brand = styled(Button)`
  flex: none;
  padding-inline: 0;
`;

export const LoginButton = styled(Button)`
  flex: none;

  @media (width <= 820px) {
    margin-left: auto;
  }

  @media (width <= 520px) {
    && {
      min-height: 40px;
      padding-inline: 16px;
      font-size: 14px;
    }
  }
`;

export const BrandLetter = styled.span`
  display: inline-block;
  margin-right: 16px;
  padding-bottom: 3px;
  border-bottom: 5px solid var(--color-light-status-negative);
  color: var(--color-light-status-negative);
  font-size: 45px;
  font-weight: 700;
  line-height: 0.82;

  /* в макете верх «А» на уровне заголовка, а не по центру двух строк */
  transform: translateY(10px);
`;

export const BrandName = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  color: var(--color-light-text-primary);
  font-size: 24px;
  font-weight: 600;
  line-height: 1.15;
`;

export const BrandCaption = styled.small`
  margin-top: 3px;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  font-weight: 400;
`;

export const Navigation = styled.nav`
  display: flex;
  gap: 40px;
  margin-right: 40px;
  margin-left: auto;

  && a {
    padding-inline: 0;
    color: var(--color-light-text-secondary);
    font-size: 16px;
    font-weight: 400;
  }

  && a:hover {
    color: var(--color-light-text-primary);
  }
`;

export const Content = styled.main`
  flex: 1;
  width: 100%;
  overflow-wrap: anywhere;
`;

export const Footer = styled.footer`
  margin-top: 64px;
`;

export const FooterLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
`;

export const FooterInner = styled.div`
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  width: min(100%, var(--app-content-max-width));
  margin-inline: auto;
  padding: 24px var(--app-page-padding) 32px;
  border-top: 1px solid var(--color-light-neutral-translucent-200);

  > span {
    line-height: 1.6;
  }
`;

export const Container = styled.div`
  display: flex;
  min-height: 100vh;
  min-height: 100dvh;
  flex-direction: column;
  background: var(--color-light-base-bg-primary);

  @media (width <= 820px) {
    ${HeaderInner} {
      min-height: 88px;
      flex-wrap: wrap;
      padding-block: 16px;
    }

    ${BrandLetter} {
      font-size: 36px;
    }

    ${BrandName} {
      font-size: 18px;
    }

    ${Navigation} {
      order: 3;
      width: 100%;
      justify-content: space-between;
      margin-inline: 0;

      > * {
        flex: 1;
      }
    }
  }

  @media (width <= 520px) {
    ${BrandName} {
      font-size: 15px;
    }

    ${BrandCaption} {
      display: none;
    }

    ${Navigation} {
      gap: 0;

      button,
      a {
        padding-inline: 4px;
        font-size: 12px;
      }
    }

    ${FooterInner} {
      flex-direction: column;
      align-items: flex-start;
    }
  }
`;
