import type { InputHTMLAttributes } from "react";

import { CheckLabel, CheckNative } from "./styles";

interface IProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

export function CheckField(props: IProps) {
  const { label, ...rest } = props;

  return (
    <CheckLabel>
      <CheckNative type="checkbox" {...rest} />
      {label}
    </CheckLabel>
  );
}
