import styled from "styled-components";

export const Container = styled.div`
  display: grid;
  grid-template-columns: 272px minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-light-base-bg-secondary);

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
  }
`;

export const Workspace = styled.div`
  min-width: 0;
`;

export const Header = styled.header`
  display: flex;
  align-items: center;
  min-height: 80px;
  padding: var(--gap-16) var(--app-page-padding);
  border-bottom: 1px solid var(--color-light-neutral-translucent-200);
  background: var(--color-light-base-bg-primary);
`;

export const Content = styled.main`
  width: 100%;
  max-width: var(--app-content-max-width);
  margin-inline: auto;
  padding: var(--app-page-padding);
  overflow-wrap: anywhere;

  @media (max-width: 600px) {
    padding: var(--gap-16);
  }
`;
