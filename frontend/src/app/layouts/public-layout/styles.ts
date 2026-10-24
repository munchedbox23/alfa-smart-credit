import styled from "styled-components";

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-light-base-bg-primary);
`;

export const Header = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--gap-16);
  min-height: 80px;
  padding: var(--gap-16) var(--app-page-padding);
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);
`;

export const Content = styled.main`
  flex: 1;
  width: 100%;
  max-width: var(--app-content-max-width);
  margin-inline: auto;
  padding: var(--gap-32) var(--app-page-padding);
  overflow-wrap: anywhere;
`;

export const Footer = styled.footer`
  padding: var(--gap-24) var(--app-page-padding);
  border-top: 1px solid var(--color-light-neutral-translucent-200);
`;
