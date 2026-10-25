import type { ButtonHTMLAttributes } from "react";

import type { LinkProps } from "react-router-dom";

import { type ActionVariant, StyledButton, StyledLink } from "./styles";

interface ICommonProps {
  variant?: ActionVariant;
  block?: boolean;
}

interface IButtonProps extends ICommonProps, ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

interface ILinkProps extends ICommonProps, LinkProps {}

export function ActionButton(props: IButtonProps) {
  const {
    variant = "primary",
    block = false,
    loading = false,
    disabled,
    type = "button",
    ...rest
  } = props;

  return (
    <StyledButton
      $variant={variant}
      $block={block}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    />
  );
}

export function ActionLink(props: ILinkProps) {
  const { variant = "primary", block = false, ...rest } = props;

  return <StyledLink $variant={variant} $block={block} {...rest} />;
}
