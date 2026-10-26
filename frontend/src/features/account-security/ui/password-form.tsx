import { type FormEvent, useState } from "react";

import { useMutation } from "@tanstack/react-query";

import { changePassword, useSession } from "@entities/session";
import { ApiError } from "@shared/api";
import { UiIcon } from "@shared/assets";
import { ActionButton, FormField, TextInput } from "@shared/ui";

import { SECURITY_COPY } from "../constants";
import { checkPassword, isStrong } from "../lib";
import { Form, Message, Rule, Rules } from "./styles";

const CHECK_SIZE = 14;

export function PasswordForm() {
  const { user } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const change = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setRepeat("");
    },
  });
  const checks = checkPassword(current, next);
  const mismatch = repeat.length > 0 && repeat !== next;
  const ready = current.length > 0 && isStrong(checks) && repeat === next;
  const currentError =
    change.error instanceof ApiError
      ? change.error.fieldErrors.find((item) => item.field === "current_password")?.message
      : undefined;
  const generalError =
    change.isError && !currentError && change.error instanceof Error
      ? change.error.message
      : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready) {
      change.mutate();
    }
  };

  return (
    <Form onSubmit={submit} noValidate>
      <input
        type="text"
        name="username"
        autoComplete="username"
        defaultValue={user?.phone}
        hidden
        readOnly
      />
      <FormField id="password-current" label={SECURITY_COPY.current} error={currentError}>
        <TextInput
          id="password-current"
          type="password"
          autoComplete="current-password"
          value={current}
          invalid={Boolean(currentError)}
          onChange={(event) => setCurrent(event.target.value)}
        />
      </FormField>
      <FormField id="password-next" label={SECURITY_COPY.next}>
        <TextInput
          id="password-next"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
        />
      </FormField>
      <Rules aria-label="Требования к паролю">
        {SECURITY_COPY.rules.map(({ key, title }) => (
          <Rule key={key} $ok={checks[key]}>
            <UiIcon name={checks[key] ? "check" : "close"} size={CHECK_SIZE} />
            {title}
          </Rule>
        ))}
      </Rules>
      <FormField
        id="password-repeat"
        label={SECURITY_COPY.repeat}
        error={mismatch ? SECURITY_COPY.mismatch : undefined}
      >
        <TextInput
          id="password-repeat"
          type="password"
          autoComplete="new-password"
          value={repeat}
          invalid={mismatch}
          onChange={(event) => setRepeat(event.target.value)}
        />
      </FormField>
      {generalError && (
        <Message $tone="error" role="alert">
          {generalError}
        </Message>
      )}
      {change.isSuccess && (
        <Message $tone="success" role="status">
          {SECURITY_COPY.success}
        </Message>
      )}
      <div>
        <ActionButton type="submit" disabled={!ready} loading={change.isPending}>
          {SECURITY_COPY.submit}
        </ActionButton>
      </div>
    </Form>
  );
}
