import { Link } from "react-router-dom";
import styled from "styled-components";

export const Container = styled.header`
  position: sticky;
  z-index: 10;
  top: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  height: var(--cabinet-header-height);
  padding-inline: 32px;
  border-bottom: 1px solid var(--cabinet-border);
  background: var(--cabinet-surface);

  @media (width <= 767px) {
    padding-inline: 16px;
  }
`;

export const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 20px;
  width: max-content;
  color: inherit;
  text-decoration: none;

  @media (width <= 767px) {
    gap: 12px;
  }
`;

export const AssistantLauncher = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding-inline: 14px 18px;
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-tone-lilac);
  color: var(--cabinet-ink);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    background: #e9defd;
  }

  @media (width <= 960px) {
    min-width: 0;
    justify-self: end;
  }

  @media (width <= 767px) {
    padding-inline: 10px;
  }
`;

export const AssistantLabel = styled.span`
  @media (width <= 767px) {
    display: none;
  }
`;

export const Actions = styled.div`
  display: flex;
  gap: 24px;
  align-items: center;
  min-width: 0;
`;

export const Account = styled.div`
  display: grid;
  gap: 5px;
  min-width: 0;
  padding-left: 20px;
  border-left: 1px solid var(--cabinet-border);

  @media (width <= 1100px) {
    display: none;
  }
`;

export const AccountCompany = styled.span`
  overflow: hidden;
  color: var(--cabinet-text);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const AccountPerson = styled.span`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
  white-space: nowrap;
`;

export const LogoutButton = styled.button`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  height: 40px;
  padding-inline: 12px 16px;
  border: 1px solid var(--cabinet-border);
  border-radius: var(--cabinet-radius-control);
  background: var(--cabinet-surface);
  color: var(--cabinet-text);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease;

  &:hover {
    border-color: var(--cabinet-accent);
    color: var(--cabinet-accent);
  }

  @media (width <= 767px) {
    padding-inline: 11px;
  }
`;

export const LogoutLabel = styled.span`
  @media (width <= 767px) {
    display: none;
  }
`;
