import type { UserRole } from "@shared/types";

export interface IDemoProfileDto {
  id: string;
  role: UserRole;
  label: string;
  company_name?: string;
  phone: string;
  hint?: string;
}

export interface IDemoProfilesResponseDto {
  items: IDemoProfileDto[];
}

export interface IDemoStepDto {
  user_id: string;
  role: UserRole;
  name: string;
  company_name?: string;
  phone: string;
  action: string;
}

export interface IDemoScenarioDto {
  id: string;
  title: string;
  outcome: string;
  minutes: number;
  steps: IDemoStepDto[];
}

export interface IDemoScenariosResponseDto {
  items: IDemoScenarioDto[];
}
