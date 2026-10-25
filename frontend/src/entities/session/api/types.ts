import type { UserRole } from "@shared/types";

export interface IUserDto {
  id: string;
  role: UserRole;
  full_name: string;
  position: string;
  phone: string;
  company?: { id: string; name: string };
}

export interface ILoginResultDto {
  expires_at: string;
  user: IUserDto;
}
