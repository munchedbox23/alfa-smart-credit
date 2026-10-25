import { Link } from "react-router-dom";
import styled from "styled-components";

export const Page = styled.div`
  display: flex;
  min-height: 100dvh;
  flex-direction: column;
  background: var(--color-light-base-bg-primary);
  color: var(--color-light-text-primary);
`;

export const Header = styled.header`
  display: flex;
  min-height: 64px;
  align-items: center;
  justify-content: space-between;
  padding-inline: var(--app-page-padding);
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);

  @media (width <= 820px) {
    min-height: 72px;
    padding-inline: 24px;
  }
`;

export const BackLink = styled(Link)`
  display: inline-flex;
  gap: 10px;
  align-items: center;
  color: var(--color-light-text-primary);
  font-size: 15px;
  text-decoration: none;

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 3px;
  }

  /* На телефоне оставляем одну стрелку, подпись остаётся для скринридеров */
  @media (width <= 820px) {
    width: 40px;
    height: 40px;
    justify-content: center;
    border: 1px solid var(--color-light-neutral-translucent-300);
    border-radius: var(--border-radius-circle);
  }
`;

export const BackLinkLabel = styled.span`
  @media (width <= 820px) {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

export const Main = styled.main`
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 650fr) minmax(0, 636fr);
  gap: 58px;
  padding: 24px 48px;

  @media (width <= 1000px) {
    grid-template-columns: minmax(0, 1fr);
    padding-block: 32px;
  }

  @media (width <= 820px) {
    padding: 28px 24px 24px;
  }
`;

export const Card = styled.section`
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 18px;
  padding: 32px 40px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 28px;

  @media (width <= 820px) {
    padding: 0;
    border: 0;
    border-radius: 0;
  }
`;

export const Heading = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const Title = styled.h1`
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  line-height: 40px;

  @media (width <= 820px) {
    font-size: 30px;
    line-height: 38px;
  }
`;

export const Subtitle = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 16px;
  line-height: 24px;

  @media (width <= 820px) {
    font-size: 15px;
    line-height: 22px;
  }
`;

export const DesktopText = styled.span`
  @media (width <= 820px) {
    display: none;
  }
`;

export const MobileText = styled.span`
  display: none;

  @media (width <= 820px) {
    display: block;
  }
`;

export const Tabs = styled.div`
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: var(--color-light-neutral-100);
`;

export const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  min-height: 40px;
  border: 0;
  border-radius: 9px;
  background: ${({ $active }) => ($active ? "var(--color-light-base-bg-primary)" : "transparent")};
  box-shadow: ${({ $active }) => ($active ? "0 1px 3px rgb(0 0 0 / 10%)" : "none")};
  color: ${({ $active }) =>
    $active ? "var(--color-light-text-primary)" : "var(--color-light-text-secondary)"};
  cursor: pointer;
  font-size: 15px;
  font-weight: 700;

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 2px;
  }
`;

export const Lead = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 20px;

  @media (width <= 820px) {
    display: none;
  }
`;

export const SecurityNote = styled.div`
  display: flex;
  gap: 14px;
  padding: 14px 18px;
  border-radius: 14px;
  background: var(--color-light-status-negative-bg, #fff0ec);
  color: var(--color-light-status-negative);
`;

export const SecurityTitle = styled.strong`
  display: block;
  color: var(--color-light-text-primary);
  font-size: 15px;
  line-height: 22px;
`;

export const SecurityText = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 21px;
`;

export const Panel = styled.aside<{ $view: "client" | "staff" }>`
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 20px;
  padding: 32px 40px;
  border-radius: 28px;
  background: ${({ $view }) => ($view === "client" ? "#fff0ec" : "#f3f0ff")};

  @media (width <= 1000px) {
    display: none;
  }
`;

export const Eyebrow = styled.p`
  margin: 0;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 18px;
  text-transform: uppercase;
`;

export const PanelTitle = styled.h2`
  margin: 0;
  font-size: 38px;
  font-weight: 700;
  line-height: 46px;
`;

export const PanelText = styled.p`
  margin: 12px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 17px;
  line-height: 26px;
`;

export const Benefits = styled.ul`
  display: flex;
  margin: 0;
  padding: 0;
  flex-direction: column;
  gap: 8px;
  list-style: none;
`;

export const BenefitItem = styled.li`
  display: flex;
  min-height: 32px;
  gap: 14px;
  align-items: center;
  font-size: 17px;
  line-height: 24px;
`;

export const BenefitMark = styled.span`
  display: inline-flex;
  flex: none;
  color: var(--color-light-status-negative);
`;

export const Illustration = styled.div`
  display: flex;
  width: min(220px, 100%);
  margin-inline: auto;

  svg {
    width: 100%;
    height: auto;
    overflow: visible;
  }
`;

export const Queue = styled.div`
  display: flex;
  padding: 20px 24px;
  flex-direction: column;
  gap: 12px;
  border-radius: 20px;
  background: var(--color-light-base-bg-primary);
`;

export const QueueHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
`;

export const QueueTitle = styled.strong`
  font-size: 19px;
  line-height: 28px;
`;

export const QueueCount = styled.span`
  color: var(--color-light-text-secondary);
  font-size: 13px;
`;

export const QueueItem = styled.div`
  display: flex;
  gap: 14px;
  align-items: center;
`;

export const QueueAvatar = styled.span<{ $tone: "peach" | "grey" | "violet" }>`
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: var(--border-radius-circle);
  background: ${({ $tone }) =>
    $tone === "peach" ? "#fff0ec" : $tone === "violet" ? "#f3f0ff" : "#f3f4f5"};
  color: var(--color-light-status-negative);
  font-weight: 700;
  place-items: center;
`;

export const QueueBody = styled.div`
  flex: 1;
  min-width: 0;
`;

export const QueueCompany = styled.strong`
  display: block;
  font-size: 15px;
  line-height: 22px;
`;

export const QueueDetails = styled.small`
  color: var(--color-light-text-secondary);
  font-size: 13px;
`;

export const QueueStatus = styled.em`
  padding: 4px 12px;
  border-radius: 8px;
  background: #f3f4f5;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  font-style: normal;
`;
