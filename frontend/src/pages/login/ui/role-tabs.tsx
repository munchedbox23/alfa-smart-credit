import { LOGIN_TABS, type LoginTab } from "../model/constants";
import { Tab, Tabs } from "./styles";

interface IProps {
  value: LoginTab;
  onChange: (tab: LoginTab) => void;
}

export function RoleTabs(props: IProps) {
  const { value, onChange } = props;

  return (
    <Tabs role="tablist" aria-label="Тип входа">
      {LOGIN_TABS.map((tab) => (
        <Tab
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          $active={value === tab.id}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </Tab>
      ))}
    </Tabs>
  );
}
