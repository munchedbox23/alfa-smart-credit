import type { IRights } from "@entities/company-team";

export function describeInvitedRights(rights: IRights) {
  const items: string[] = [];

  if (rights.canPrepare) {
    items.push("Готовить заявки");
  }
  if (rights.canSubmit) {
    items.push("Подавать заявки и отвечать банку");
  }
  if (rights.canAccept && rights.canSign) {
    items.push("Принимать условия и подписывать");
  }

  return items;
}
