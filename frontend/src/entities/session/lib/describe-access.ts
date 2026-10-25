import type { ISessionUser } from "../model/types";

const REPRESENTATIVE_TITLE = "Представитель";

export interface IAccessDescription {
  roleTitle: string;
  rights: string;
}

export function describeAccess(
  user: Pick<ISessionUser, "canSign" | "position">,
): IAccessDescription {
  return user.canSign
    ? { roleTitle: user.position, rights: "право подписи" }
    : { roleTitle: REPRESENTATIVE_TITLE, rights: "подача заявок" };
}
