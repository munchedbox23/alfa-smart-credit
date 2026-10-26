import type { TextareaHTMLAttributes } from "react";

import { TextArea } from "./styles";

interface IProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function TextAreaInput(props: IProps) {
  const { invalid = false, ...rest } = props;

  return <TextArea aria-invalid={invalid || undefined} {...rest} />;
}
