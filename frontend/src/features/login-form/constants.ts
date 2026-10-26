import type { UserRole } from "@shared/types";

export type LoginVariant = "client" | "staff";

interface IVariantConfig {
  role: UserRole;
  requiresConsent: boolean;
  loginLabel: string;
  loginPlaceholder: string;
  loginRequiredMessage: string;
}

export const VARIANT_CONFIG: Record<LoginVariant, IVariantConfig> = {
  client: {
    role: "ENTREPRENEUR",
    requiresConsent: true,
    loginLabel: "Телефон или логин",
    loginPlaceholder: "Введите телефон или логин",
    loginRequiredMessage: "Введите телефон или логин",
  },
  staff: {
    role: "MANAGER",
    requiresConsent: false,
    loginLabel: "Логин сотрудника",
    loginPlaceholder: "Введите логин",
    loginRequiredMessage: "Введите логин",
  },
};

export const INCOMPLETE_PHONE_MESSAGE = "Введите номер телефона полностью";
export const PRIVACY_UNAVAILABLE_MESSAGE =
  "Не удалось загрузить условия обработки данных. Обновите страницу и попробуйте снова";
export const REQUIRED_PASSWORD_MESSAGE = "Введите пароль";
export const LOGIN_FAILED_MESSAGE = "Не удалось войти. Попробуйте ещё раз";
