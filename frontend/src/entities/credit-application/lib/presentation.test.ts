import type { IApplicationListItem } from "../model/types";
import { needsAttention, presentApplication } from "./presentation";

function item(overrides: Partial<IApplicationListItem>): IApplicationListItem {
  return {
    id: "1",
    number: 1042,
    title: "№1042",
    product: { id: "credit_unsecured", name: "Кредит", family: "CREDIT" },
    status: "APPROVED",
    version: 1,
    updatedAt: "2026-10-25T12:00:00Z",
    handedOff: false,
    ...overrides,
  };
}

describe("presentApplication", () => {
  test("a representative sees the offer, then the hand-off status", () => {
    const viewer = { canSign: false };

    expect(presentApplication(item({ disbursementStatus: "OFFER_PENDING" }), viewer).label).toBe(
      "Предложение готово",
    );
    expect(
      presentApplication(item({ disbursementStatus: "OFFER_PENDING", handedOff: true }), viewer)
        .label,
    ).toBe("Передано подписанту");
  });

  test("a signatory is asked to sign", () => {
    expect(
      presentApplication(item({ disbursementStatus: "OFFER_PENDING" }), { canSign: true }),
    ).toMatchObject({ label: "Нужна подпись", tone: "warning" });
  });

  test("covers the other statuses", () => {
    const viewer = { canSign: false };

    expect(presentApplication(item({ status: "DRAFT" }), viewer).label).toBe("Не отправлен");
    expect(presentApplication(item({ status: "MANUAL_REVIEW" }), viewer).label).toBe("У менеджера");
    expect(presentApplication(item({ status: "WAITING_FOR_CLIENT" }), viewer).actionLabel).toBe(
      "Ответить на запрос",
    );
    expect(presentApplication(item({ disbursementStatus: "DISBURSED" }), viewer).label).toBe(
      "Выдача смоделирована",
    );
  });
});

describe("needsAttention", () => {
  test("bank requests are urgent for everyone", () => {
    expect(needsAttention(item({ status: "WAITING_FOR_CLIENT" }), { canSign: false })).toBe(true);
  });

  test("an offer is urgent only for the signatory", () => {
    const pending = item({ disbursementStatus: "OFFER_PENDING" });

    expect(needsAttention(pending, { canSign: true })).toBe(true);
    expect(needsAttention(pending, { canSign: false })).toBe(false);
  });
});
