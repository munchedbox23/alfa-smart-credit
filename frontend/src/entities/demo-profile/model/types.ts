import type { UserRole } from "@shared/types";

export interface IDemoProfile {
  id: string;
  role: UserRole;
  label: string;
  phone: string;
  hint?: string;
}
