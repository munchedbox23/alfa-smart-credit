import type { InputHTMLAttributes } from "react";

import { Input } from "./styles";

interface IProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function TextInput(props: IProps) {
  const { invalid = false, ...rest } = props;

  return <Input aria-invalid={invalid || undefined} {...rest} />;
}
