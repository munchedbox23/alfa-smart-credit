import { NavLink } from "react-router-dom";
import styled from "styled-components";

export const Container = styled.aside`
  display: flex;
  flex-direction: column;
  width: var(--cabinet-sidebar-width);
  min-height: calc(100dvh - var(--cabinet-header-height));
  padding: 32px 16px 56px;
  border-right: 1px solid var(--cabinet-border);
  background: var(--cabinet-surface);

  @media (width <= 960px) {
    width: auto;
    min-height: 0;
    padding: 12px 16px;
    border-right: 0;
    border-bottom: 1px solid var(--cabinet-border);
  }
`;

export const Navigation = styled.nav`
  display: grid;
  gap: 12px;

  @media (width <= 960px) {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
  }
`;

export const NavItem = styled(NavLink)<{ $muted: boolean }>`
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 16px 5px;
  border-radius: var(--cabinet-radius-control);
  color: ${({ $muted }) => ($muted ? "var(--cabinet-muted)" : "var(--cabinet-text)")};
  font-size: 14px;
  line-height: 17px;
  text-decoration: none;
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--cabinet-bg);
  }

  &[aria-current="page"] {
    background: var(--cabinet-accent-soft);
    color: var(--cabinet-accent);
  }

  @media (width <= 960px) {
    flex: none;
    height: 40px;
    white-space: nowrap;
  }
`;

export const Note = styled.p`
  margin-top: auto;
  padding-inline: 8px;
  color: var(--cabinet-muted);
  font-size: 11px;
  line-height: 18px;
  white-space: pre-line;

  @media (width <= 960px) {
    display: none;
  }
`;
