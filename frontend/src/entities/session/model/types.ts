import type { UserRole } from "@shared/types";

export interface ISessionUser {
  id: string;
  role: UserRole;
  fullName: string;
  position: string;
  phone: string;
  companyName?: string;
}

export type SessionStatus = "loading" | "authenticated" | "anonymous";
