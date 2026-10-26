import type { ISessionUser } from "../model/types";

const REPRESENTATIVE_TITLE = "Представитель";

export interface IAccessDescription {
  roleTitle: string;
  rights: string;
}

type AccessSubject = Pick<ISessionUser, "canPrepare" | "canSubmit" | "canSign" | "position">;

export function describeAccess(user: AccessSubject): IAccessDescription {
  if (user.canSign) {
    return { roleTitle: user.position, rights: "право подписи" };
  }
  if (user.canSubmit) {
    return { roleTitle: REPRESENTATIVE_TITLE, rights: "подача заявок" };
  }

  return { roleTitle: user.position, rights: "подготовка заявок" };
}

export type StaffRoleKey = "riskAdmin" | "underwriter" | "manager";

export function staffRole(user: Pick<ISessionUser, "canDecide" | "canManagePolicy">): StaffRoleKey {
  if (user.canManagePolicy) {
    return "riskAdmin";
  }

  return user.canDecide ? "underwriter" : "manager";
}
