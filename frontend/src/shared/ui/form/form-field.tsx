import type { ReactNode } from "react";

import { ErrorText, Field, Hint, Label } from "./styles";

interface IProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FormField(props: IProps) {
  const { id, label, hint, error, children } = props;

  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <ErrorText role="alert">{error}</ErrorText> : hint && <Hint>{hint}</Hint>}
    </Field>
  );
}
