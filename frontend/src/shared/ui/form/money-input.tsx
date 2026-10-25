import { useState } from "react";

import { formatRubles } from "../../lib/format-money";
import { TextInput } from "./text-input";

const NON_DIGITS = /\D/g;
const GROUPING = new Intl.NumberFormat("ru-RU");

interface IProps {
  id: string;
  value?: number;
  invalid?: boolean;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: number | undefined) => void;
}

export function MoneyInput(props: IProps) {
  const { id, value, invalid, placeholder, disabled, onChange } = props;
  const [isFocused, setIsFocused] = useState(false);

  const text = value === undefined ? "" : isFocused ? GROUPING.format(value) : formatRubles(value);

  return (
    <TextInput
      id={id}
      inputMode="numeric"
      autoComplete="off"
      value={text}
      invalid={invalid}
      placeholder={placeholder}
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onChange={(event) => {
        const digits = event.target.value.replace(NON_DIGITS, "");

        onChange(digits === "" ? undefined : Number(digits));
      }}
    />
  );
}
