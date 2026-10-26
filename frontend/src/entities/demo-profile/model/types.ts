import type { UserRole } from "@shared/types";

export interface IDemoProfile {
  id: string;
  role: UserRole;
  label: string;
  phone: string;
  hint?: string;
}

export interface IDemoStep {
  userId: string;
  role: UserRole;
  name: string;
  companyName?: string;
  phone: string;
  action: string;
}

export interface IDemoScenario {
  id: string;
  title: string;
  outcome: string;
  minutes: number;
  steps: IDemoStep[];
}
