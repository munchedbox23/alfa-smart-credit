import { BRAND_TEXT } from "@shared/constants";

import { Caption, Letter, Logo, Name } from "./styles";

export function BrandLogo() {
  return (
    <Logo>
      <Letter aria-hidden="true">А</Letter>
      <Name>
        {BRAND_TEXT.headerName}
        <Caption>{BRAND_TEXT.headerCaption}</Caption>
      </Name>
    </Logo>
  );
}
