import type { IDemoProfileDto } from "../api";
import type { IDemoProfile } from "../model/types";

export function mapDemoProfile(dto: IDemoProfileDto): IDemoProfile {
  const { id, role, label, phone, hint } = dto;

  return { id, role, label, phone, hint };
}
