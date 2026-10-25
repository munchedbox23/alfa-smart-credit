import { formatLongDate } from "../../lib/format-date";
import { DateBox, DateNative, DateText } from "./styles";

interface IProps {
  id: string;
  value?: string;
  min?: string;
  max?: string;
  invalid?: boolean;
  disabled?: boolean;
  placeholder?: string;
  onChange: (value: string | undefined) => void;
}

export function DateInput(props: IProps) {
  const { id, value, min, max, invalid, disabled, placeholder, onChange } = props;

  return (
    <DateBox>
      <DateText aria-hidden="true" aria-invalid={invalid || undefined}>
        {value ? formatLongDate(value) : placeholder}
      </DateText>
      <DateNative
        id={id}
        type="date"
        value={value ?? ""}
        min={min}
        max={max}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onClick={(event) => event.currentTarget.showPicker?.()}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
    </DateBox>
  );
}
