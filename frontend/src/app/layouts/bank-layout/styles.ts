import styled from "styled-components";

export const Shell = styled.div`
  display: grid;
  grid-template-columns: var(--bank-rail-width) minmax(0, 1fr);
  min-height: 100dvh;
  background: var(--bank-canvas);
  color: var(--bank-text);
  font-family: Inter, var(--font-family);

  @media (width <= 1024px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Column = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const Topbar = styled.header`
  position: sticky;
  z-index: 30;
  top: 0;
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  height: var(--bank-topbar-height);
  padding-inline: var(--bank-gutter);
  border-bottom: 1px solid var(--bank-line);
  background: rgb(242 243 248 / 86%);
  backdrop-filter: blur(14px);

  --shell-control-border: var(--bank-line-strong);
  --shell-control-bg: var(--bank-card);
  --shell-control-color: var(--bank-ink);
  --shell-badge-ring: var(--bank-canvas);

  @media (width <= 767px) {
    padding-inline: 16px;
  }
`;

export const Menu = styled.button`
  display: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--bank-line-strong);
  border-radius: var(--bank-radius-sm);
  background: var(--bank-card);
  color: var(--bank-ink);
  cursor: pointer;

  @media (width <= 1024px) {
    display: inline-flex;
  }
`;

export const Search = styled.form`
  position: relative;
  display: flex;
  flex: 1;
  max-width: 460px;
  min-width: 0;
`;

export const SearchIcon = styled.span`
  position: absolute;
  top: 50%;
  left: 14px;
  display: inline-flex;
  color: var(--bank-muted);
  transform: translateY(-50%);
  pointer-events: none;
`;

export const SearchInput = styled.input`
  width: 100%;
  min-width: 0;
  height: 42px;
  padding: 0 14px 0 42px;
  border: 1px solid var(--bank-line-strong);
  border-radius: var(--bank-radius-md);
  background: var(--bank-card);
  color: var(--bank-ink);
  font-size: 14px;

  &::placeholder {
    color: var(--bank-muted);
  }

  &:focus-visible {
    border-color: var(--bank-violet);
    outline: 3px solid var(--bank-violet-soft);
  }
`;

export const Tools = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  margin-left: auto;
`;

export const Content = styled.main`
  flex: 1;
  width: 100%;
  min-width: 0;
  max-width: 1480px;
  margin-inline: auto;
  padding: 28px var(--bank-gutter) 56px;

  @media (width <= 767px) {
    padding: 20px 16px 40px;
  }
`;

export const Greeting = styled.p`
  color: var(--bank-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;

  @media (width <= 1024px) {
    margin-right: auto;
  }
`;
