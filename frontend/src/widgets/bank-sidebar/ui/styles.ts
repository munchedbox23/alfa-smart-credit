import { NavLink } from "react-router-dom";
import styled from "styled-components";

export const Rail = styled.aside<{ $open: boolean }>`
  position: sticky;
  z-index: 60;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 28px;
  width: var(--bank-rail-width);
  height: 100dvh;
  padding: 24px 16px 20px;
  overflow-y: auto;
  background:
    radial-gradient(120% 60% at 0% 0%, rgb(106 79 214 / 26%), transparent 60%), var(--bank-rail);
  color: var(--bank-rail-text);

  @media (width <= 1024px) {
    position: fixed;
    inset: 0 auto 0 0;
    transform: translateX(${({ $open }) => ($open ? "0" : "-100%")});
    transition: transform 0.22s ease;
    box-shadow: ${({ $open }) => ($open ? "0 0 0 100vmax rgb(22 21 43 / 52%)" : "none")};
  }
`;

export const Brand = styled(NavLink)`
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 4px 8px;
  color: inherit;
  text-decoration: none;
`;

export const BrandLetter = styled.span`
  display: inline-block;
  padding-bottom: 3px;
  border-bottom: 4px solid var(--bank-accent);
  color: var(--bank-accent);
  font-size: 34px;
  font-weight: 700;
  line-height: 0.82;
`;

export const BrandText = styled.span`
  display: grid;
  gap: 2px;
`;

export const BrandName = styled.span`
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  line-height: 19px;
`;

export const BrandCaption = styled.span`
  color: var(--bank-rail-muted);
  font-size: 12px;
  line-height: 14px;
`;

export const Navigation = styled.nav`
  display: grid;
  gap: 4px;
`;

export const NavTitle = styled.p`
  margin-bottom: 8px;
  padding-inline: 12px;
  color: var(--bank-rail-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 14px;
  text-transform: uppercase;
`;

export const NavItem = styled(NavLink)`
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  border-radius: var(--bank-radius-md);
  color: var(--bank-rail-text);
  font-size: 14px;
  font-weight: 500;
  line-height: 17px;
  text-decoration: none;
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--bank-rail-hover);
  }

  &[aria-current="page"] {
    background: var(--bank-rail-active);
    box-shadow: inset 3px 0 0 var(--bank-accent);
    font-weight: 700;
  }

  svg {
    flex: none;
    opacity: 0.85;
  }
`;

export const NavCount = styled.span`
  margin-left: auto;
  min-width: 22px;
  padding: 2px 7px;
  border-radius: 11px;
  background: var(--bank-accent);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

export const Account = styled.div`
  display: grid;
  gap: 14px;
  margin-top: auto;
  padding: 16px;
  border: 1px solid var(--bank-rail-line);
  border-radius: var(--bank-radius-lg);
  background: rgb(255 255 255 / 4%);
`;

export const Person = styled.div`
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
`;

export const Avatar = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: linear-gradient(135deg, #8c73e7, #5a3fc4);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
`;

export const PersonText = styled.div`
  display: grid;
  gap: 3px;
  min-width: 0;
`;

export const PersonName = styled.p`
  overflow: hidden;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const PersonRole = styled.p`
  color: var(--bank-rail-muted);
  font-size: 12px;
  line-height: 15px;
`;

export const Rights = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const RightTag = styled.li`
  padding: 3px 9px;
  border-radius: 8px;
  background: var(--bank-rail-hover);
  color: var(--bank-rail-text);
  font-size: 11px;
  line-height: 14px;
`;

export const Logout = styled.button`
  display: inline-flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  border: 1px solid var(--bank-rail-line);
  border-radius: var(--bank-radius-sm);
  background: transparent;
  color: var(--bank-rail-text);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--bank-rail-hover);
  }
`;
