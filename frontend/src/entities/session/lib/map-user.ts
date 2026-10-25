import type { IUserDto } from "../api";
import type { ISessionUser } from "../model/types";

export function mapUser(dto: IUserDto): ISessionUser {
  const { id, role, full_name: fullName, position, phone, company } = dto;

  return { id, role, fullName, position, phone, companyName: company?.name };
}
