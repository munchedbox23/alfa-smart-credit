import type { IDemoProfileDto, IDemoScenarioDto } from "../api";
import type { IDemoProfile, IDemoScenario } from "../model/types";

export function mapDemoProfile(dto: IDemoProfileDto): IDemoProfile {
  const { id, role, label, phone, hint } = dto;

  return { id, role, label, phone, hint };
}

export function mapDemoScenario(dto: IDemoScenarioDto): IDemoScenario {
  return {
    id: dto.id,
    title: dto.title,
    outcome: dto.outcome,
    minutes: dto.minutes,
    steps: dto.steps.map((step) => ({
      userId: step.user_id,
      role: step.role,
      name: step.name,
      companyName: step.company_name,
      phone: step.phone,
      action: step.action,
    })),
  };
}
