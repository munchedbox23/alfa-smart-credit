import {
  INCOMPLETE_PHONE_MESSAGE,
  type LoginVariant,
  REQUIRED_PASSWORD_MESSAGE,
  VARIANT_CONFIG,
} from "../constants";
import { isPhoneComplete, looksLikePhone } from "./login-input";

export interface ILoginValues {
  login: string;
  password: string;
}

export interface ILoginErrors {
  login?: string;
  password?: string;
}

export function validateLogin(values: ILoginValues, variant: LoginVariant): ILoginErrors {
  const errors: ILoginErrors = {};

  if (!values.login.trim()) {
    errors.login = VARIANT_CONFIG[variant].loginRequiredMessage;
  } else if (looksLikePhone(values.login) && !isPhoneComplete(values.login)) {
    errors.login = INCOMPLETE_PHONE_MESSAGE;
  }

  if (!values.password) {
    errors.password = REQUIRED_PASSWORD_MESSAGE;
  }

  return errors;
}
