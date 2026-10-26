import type { RecommendedAction } from "@entities/staff-application";
import { WorkTag } from "@shared/ui";

import { ACTION_TITLES, DIALOG_COPY } from "../../constants";
import { ErrorText, Notice } from "../styles";
import { isOverride } from "./lib";

interface IOverrideProps {
  recommended?: RecommendedAction;
  chosen: RecommendedAction;
}

export function OverrideNotice(props: IOverrideProps) {
  const { recommended, chosen } = props;

  if (!recommended || !isOverride({ recommended, chosen })) {
    return null;
  }

  return (
    <Notice $tone="amber" role="note">
      <span>
        <WorkTag $tone="amber">{DIALOG_COPY.overrideTitle}</WorkTag>
        <br />
        {DIALOG_COPY.overrideText(ACTION_TITLES[recommended])}
      </span>
    </Notice>
  );
}

export function FormError(props: { message?: string }) {
  return props.message ? <ErrorText role="alert">{props.message}</ErrorText> : null;
}
