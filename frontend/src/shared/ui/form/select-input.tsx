import type { SelectHTMLAttributes } from "react";

import { UiIcon } from "../../assets/icons/ui-icon";
import { Select, SelectBox } from "./styles";

const CHEVRON_SIZE = 18;

export interface ISelectOption {
  value: string;
  label: string;
}

interface IProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly ISelectOption[];
  placeholder?: string;
  invalid?: boolean;
}

export function SelectInput(props: IProps) {
  const { options, placeholder, invalid = false, ...rest } = props;

  return (
    <SelectBox>
      <Select aria-invalid={invalid || undefined} {...rest}>
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <UiIcon name="chevronDown" size={CHEVRON_SIZE} />
    </SelectBox>
  );
}
