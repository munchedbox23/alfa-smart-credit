import { Link } from "react-router-dom";
import styled, { css } from "styled-components";

export type ActionVariant = "primary" | "secondary" | "link" | "inverse-link";

interface IStyleProps {
  $variant: ActionVariant;
  $block: boolean;
}

const ACTION_HEIGHT = "48px";

const buttonLike = css`
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  min-height: ${ACTION_HEIGHT};
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: var(--cabinet-radius-control);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
  text-align: left;
`;

const linkLike = css`
  display: inline;
  padding: 0;
  border: 0;
  background: none;
  font-size: 14px;
  font-weight: 400;
  line-height: 17px;
  text-align: left;
`;

export const actionStyles = css<IStyleProps>`
  cursor: pointer;
  text-decoration: none;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  ${({ $variant }) => ($variant === "primary" || $variant === "secondary" ? buttonLike : linkLike)}

  ${({ $block }) =>
    $block &&
    css`
      display: flex;
      width: 100%;
    `}

  ${({ $variant }) =>
    $variant === "primary" &&
    css`
      background: var(--cabinet-accent);
      color: #fff;

      &:hover:not(:disabled) {
        background: var(--cabinet-accent-hover);
      }
    `}

  ${({ $variant }) =>
    $variant === "secondary" &&
    css`
      border-color: var(--cabinet-border);
      background: var(--cabinet-surface);
      color: var(--cabinet-text);

      &:hover:not(:disabled) {
        border-color: var(--cabinet-muted);
      }
    `}

  ${({ $variant }) =>
    $variant === "link" &&
    css`
      color: var(--cabinet-link);

      &:hover:not(:disabled) {
        text-decoration: underline;
      }
    `}

  ${({ $variant }) =>
    $variant === "inverse-link" &&
    css`
      color: #cfc8ff;

      &:hover:not(:disabled) {
        color: #fff;
      }
    `}

  &:disabled,
  &[aria-disabled="true"] {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &[aria-busy="true"] {
    cursor: progress;
  }
`;

export const StyledButton = styled.button<IStyleProps>`
  ${actionStyles}
`;

export const StyledLink = styled(Link)<IStyleProps>`
  ${actionStyles}
`;
