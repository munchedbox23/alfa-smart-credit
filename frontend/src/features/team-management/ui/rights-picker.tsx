import type { IRights } from "@entities/company-team";

import { TEAM_COPY } from "../constants";
import { Legend, OptionHint, OptionText, OptionTitle, RightOption, RightsList } from "./styles";

interface IProps {
  value: IRights;
  onChange: (next: IRights) => void;
  disabled?: boolean;
  legend?: string;
}

function toggle(rights: IRights, key: string, checked: boolean): IRights {
  switch (key) {
    case "canPrepare":
      return { ...rights, canPrepare: checked, canSubmit: checked && rights.canSubmit };
    case "canSubmit":
      return { ...rights, canSubmit: checked, canPrepare: checked || rights.canPrepare };
    default:
      return { ...rights, canSign: checked, canAccept: checked };
  }
}

export function RightsPicker(props: IProps) {
  const { value, onChange, disabled = false, legend } = props;

  return (
    <RightsList disabled={disabled}>
      {legend && <Legend>{legend}</Legend>}
      {TEAM_COPY.rightOptions.map(({ key, title, hint }) => {
        const checked = value[key as keyof IRights];

        return (
          <RightOption key={key} $checked={checked}>
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => onChange(toggle(value, key, event.target.checked))}
            />
            <OptionText>
              <OptionTitle>{title}</OptionTitle>
              <OptionHint>{hint}</OptionHint>
            </OptionText>
          </RightOption>
        );
      })}
    </RightsList>
  );
}
