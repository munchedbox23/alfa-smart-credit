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
