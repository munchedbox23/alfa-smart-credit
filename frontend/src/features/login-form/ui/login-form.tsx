import { type FormEvent, useState } from "react";

import { Button } from "@alfalab/core-components-button";
import { Input } from "@alfalab/core-components-input";

import { DEMO_PASSWORD } from "@entities/demo-profile";
import type { ISessionUser } from "@entities/session";
import { UiIcon } from "@shared/assets";
import { BUTTON_SIZE } from "@shared/constants";

import { type LoginVariant, VARIANT_CONFIG } from "../constants";
import { useLoginForm } from "../model";
import { DemoAccountsHint } from "./demo-accounts-hint";
import { DemoScenarios } from "./demo-scenarios";
import {
  Checkbox,
  EyeButton,
  Field,
  FieldCaption,
  FieldLabel,
  Fields,
  Form,
  HintSlot,
  InputFrame,
  Legal,
  LegalLink,
  Message,
  Options,
  Remember,
} from "./styles";

interface IProps {
  variant: LoginVariant;
  privacyPath: string;
  onSuccess?: (user: ISessionUser) => void;
}

export function LoginForm(props: IProps) {
  const { variant, privacyPath, onSuccess } = props;
  const config = VARIANT_CONFIG[variant];
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const form = useLoginForm(variant, onSuccess);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    form.submit();
  };

  return (
    <Form onSubmit={handleSubmit} noValidate>
      <Fields>
        <Field>
          <FieldLabel>
            <FieldCaption htmlFor={`login-${variant}`}>{config.loginLabel}</FieldCaption>
            <HintSlot>
              <DemoAccountsHint
                role={config.role}
                onPick={(profile) => form.fillDemo(profile.phone, DEMO_PASSWORD)}
              />
            </HintSlot>
          </FieldLabel>
          <InputFrame $invalid={Boolean(form.errors.login)}>
            <Input
              block
              id={`login-${variant}`}
              name="login"
              size={BUTTON_SIZE.medium}
              autoComplete="username"
              placeholder={config.loginPlaceholder}
              value={form.values.login}
              error={Boolean(form.errors.login)}
              onChange={(_, payload) => form.setField("login", payload.value)}
            />
          </InputFrame>
          {form.errors.login && <Message>{form.errors.login}</Message>}
        </Field>
        <Field>
          <FieldLabel>
            <FieldCaption htmlFor={`password-${variant}`}>Пароль</FieldCaption>
          </FieldLabel>
          <InputFrame $invalid={Boolean(form.errors.password)}>
            <Input
              block
              id={`password-${variant}`}
              name="password"
              size={BUTTON_SIZE.medium}
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Введите пароль"
              value={form.values.password}
              error={Boolean(form.errors.password)}
              onChange={(_, payload) => form.setField("password", payload.value)}
              rightAddons={
                <EyeButton
                  type="button"
                  aria-label={isPasswordVisible ? "Скрыть пароль" : "Показать пароль"}
                  aria-pressed={isPasswordVisible}
                  onClick={() => setIsPasswordVisible((current) => !current)}
                >
                  <UiIcon name={isPasswordVisible ? "eyeOff" : "eye"} />
                </EyeButton>
              }
            />
          </InputFrame>
          {form.errors.password && <Message>{form.errors.password}</Message>}
        </Field>
      </Fields>
      <Options>
        <Remember>
          <Checkbox
            type="checkbox"
            checked={form.remember}
            onChange={(event) => form.setRemember(event.currentTarget.checked)}
          />
          Запомнить меня
        </Remember>
      </Options>
      {form.submitError && <Message role="alert">{form.submitError}</Message>}
      <Button
        type="submit"
        view="accent"
        size={BUTTON_SIZE.medium}
        block
        loading={form.isSubmitting}
      >
        Войти
      </Button>
      <DemoScenarios
        role={config.role}
        onPick={(step) => form.fillDemo(step.phone, DEMO_PASSWORD)}
      />
      {config.requiresConsent && (
        <Legal>
          Нажимая «Войти», вы соглашаетесь с{" "}
          <LegalLink to={privacyPath} target="_blank" rel="noopener noreferrer">
            условиями обработки персональных данных
          </LegalLink>
        </Legal>
      )}
    </Form>
  );
}
