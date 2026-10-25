import styled from "styled-components";

export const Container = styled.div`
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--cabinet-bg);
  color: var(--cabinet-text);
  font-family: Inter, var(--font-family);
`;

export const Body = styled.div`
  display: flex;
  align-items: stretch;

  @media (width <= 960px) {
    flex-direction: column;
  }
`;

export const Main = styled.main`
  flex: 1;
  min-width: 0;
  padding: 32px var(--cabinet-content-padding) 48px;

  @media (width <= 960px) {
    padding-inline: 24px;
  }

  @media (width <= 767px) {
    padding: 24px 16px 40px;
  }
`;

export const Content = styled.div`
  width: 100%;
  max-width: 1152px;
  margin-inline: auto;
  overflow-wrap: anywhere;
`;
