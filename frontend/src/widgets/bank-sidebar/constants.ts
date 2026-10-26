import type { StaffRoleKey } from "@entities/session";

export const STAFF_ROLE_TITLES: Record<StaffRoleKey, string> = {
  riskAdmin: "Риск-администратор",
  underwriter: "Андеррайтер",
  manager: "Кредитный менеджер",
};

export const STAFF_RIGHTS = [
  { key: "review", title: "Просмотр и переписка" },
  { key: "info", title: "Запрос сведений" },
  { key: "decide", title: "Решения по заявкам" },
  { key: "policy", title: "Правила и продукты" },
] as const;
