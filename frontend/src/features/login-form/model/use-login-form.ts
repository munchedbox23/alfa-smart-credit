import { useState } from "react";

import { useMutation } from "@tanstack/react-query";

import { usePrivacyDocument } from "@entities/legal-document";
import { type ISessionUser, login, mapUser, useSession } from "@entities/session";
import { ApiError } from "@shared/api";

import {
  LOGIN_FAILED_MESSAGE,
  type LoginVariant,
  PRIVACY_UNAVAILABLE_MESSAGE,
  VARIANT_CONFIG,
} from "../constants";
import { type ILoginErrors, formatLoginInput, validateLogin } from "../lib";

export function useLoginForm(variant: LoginVariant, onSuccess?: (user: ISessionUser) => void) {
  const { signIn } = useSession();
  const [values, setValues] = useState({ login: "", password: "" });
  const { data: privacy } = usePrivacyDocument();
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<ILoginErrors>({});
  const [consentError, setConsentError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const accepted =
        VARIANT_CONFIG[variant].requiresConsent && privacy
          ? { documentType: privacy.type, documentVersion: privacy.version }
          : undefined;

      const result = await login({
        phone: values.login.trim(),
        password: values.password,
        remember,
        consent: accepted,
      });

      return mapUser(result.user);
    },
    onSuccess: (user) => {
      signIn(user);
      onSuccess?.(user);
    },
  });

  const setField = (field: "login" | "password", value: string) => {
    setValues((current) => ({
      ...current,
      [field]: field === "login" ? formatLoginInput(value, current.login) : value,
    }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    mutation.reset();
  };

  const submit = () => {
    const nextErrors = validateLogin(values, variant);

    setErrors(nextErrors);
    setConsentError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    if (VARIANT_CONFIG[variant].requiresConsent && !privacy) {
      setConsentError(PRIVACY_UNAVAILABLE_MESSAGE);

      return;
    }

    mutation.mutate();
  };

  const fillDemo = (login: string, password: string) => {
    setValues({ login: formatLoginInput(login), password });
    setErrors({});
    mutation.reset();
  };

  const requestError = mutation.error
    ? mutation.error instanceof ApiError
      ? mutation.error.message
      : LOGIN_FAILED_MESSAGE
    : null;
  const submitError = consentError ?? requestError;

  return {
    values,
    remember,
    errors,
    submitError,
    isSubmitting: mutation.isPending,
    setField,
    setRemember,
    submit,
    fillDemo,
  };
}
