import type { ComponentPropsWithoutRef, ElementType } from "react";

import { StyledSurface, type SurfaceTone } from "./styles";

interface IProps extends ComponentPropsWithoutRef<"div"> {
  tone?: SurfaceTone;
  as?: ElementType;
}

export function Surface(props: IProps) {
  const { tone = "white", ...rest } = props;

  return <StyledSurface $tone={tone} {...rest} />;
}
