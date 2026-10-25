import type { IApplicationForm } from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";

import { buildInitialForm } from "./build-initial-form";
import { mapServerErrors, validateForm } from "./validate-form";

const NOW = new Date(2026, 9, 25);

function product(overrides: Partial<ICreditProduct> = {}): ICreditProduct {
  return {
    id: "credit_unsecured",
    family: "credit",
    name: "Бизнес-кредит без залога",
    description: "",
    secured: false,
    minAmount: 100_000,
    maxAmount: 30_000_000,
    personalLimit: 5_000_000,
    terms: [6, 12, 24],
    rate: 20,
    route: "AUTO_ELIGIBLE",
    extraFields: [],
    hasAnnuity: true,
    amountLabel: "Сумма кредита",
    termLabel: "Срок кредита",
    demo: true,
    ...overrides,
  };
}

function valid(): IApplicationForm {
  return {
    needPurpose: "WORKING_CAPITAL",
    requestedAmount: 1_200_000,
    requestedTermMonths: 24,
    fundsNeededBy: "2026-11-10",
  };
}

describe("validateForm", () => {
  test("accepts a complete form", () => {
    expect(validateForm(valid(), product(), NOW)).toEqual({});
  });

  test("checks the personal limit and minimum amount", () => {
    expect(
      validateForm({ ...valid(), requestedAmount: 6_000_000 }, product(), NOW).requestedAmount,
    ).toContain("Максимум для вас");
    expect(
      validateForm({ ...valid(), requestedAmount: 50_000 }, product(), NOW).requestedAmount,
    ).toContain("Минимум для продукта");
  });

  test("allows only product terms", () => {
    expect(
      validateForm({ ...valid(), requestedTermMonths: 18 }, product(), NOW).requestedTermMonths,
    ).toBeDefined();
  });

  test("requires a date unless the need is not urgent", () => {
    expect(
      validateForm({ ...valid(), fundsNeededBy: undefined }, product(), NOW).fundsNeededBy,
    ).toBeDefined();
    expect(
      validateForm({ ...valid(), fundsNeededBy: undefined, notUrgent: true }, product(), NOW)
        .fundsNeededBy,
    ).toBeUndefined();
    expect(
      validateForm({ ...valid(), fundsNeededBy: "2026-10-01" }, product(), NOW).fundsNeededBy,
    ).toBeDefined();
  });

  test("asks for collateral details only when collateral is declared", () => {
    const secured = product({
      secured: true,
      extraFields: ["collateral_available", "collateral_type", "estimated_collateral_value"],
    });

    expect(validateForm({ ...valid(), collateralAvailable: true }, secured, NOW)).toMatchObject({
      collateralType: expect.any(String),
      estimatedCollateralValue: expect.any(String),
    });
    expect(validateForm({ ...valid(), collateralAvailable: false }, secured, NOW)).toEqual({});
  });

  test("keeps the overdraft receipt inside the 30 day window", () => {
    const overdraft = product({
      family: "overdraft",
      hasAnnuity: false,
      extraFields: ["expected_receipt_amount", "expected_receipt_date"],
    });
    const form = { ...valid(), expectedReceiptAmount: 100_000 };

    expect(
      validateForm({ ...form, expectedReceiptDate: "2026-10-25" }, overdraft, NOW)
        .expectedReceiptDate,
    ).toBeDefined();
    expect(
      validateForm({ ...form, expectedReceiptDate: "2026-12-30" }, overdraft, NOW)
        .expectedReceiptDate,
    ).toBeDefined();
    expect(
      validateForm({ ...form, expectedReceiptDate: "2026-11-05" }, overdraft, NOW)
        .expectedReceiptDate,
    ).toBeUndefined();
  });
});

describe("mapServerErrors", () => {
  test("converts API field names to form keys and drops unknown ones", () => {
    expect(
      mapServerErrors([
        { field: "requested_amount", message: "Слишком много" },
        { field: "unknown_field", message: "?" },
      ]),
    ).toEqual({ requestedAmount: "Слишком много" });
  });
});

describe("buildInitialForm", () => {
  test("prefills from the recommendation and clamps to the personal limit", () => {
    const form = buildInitialForm({
      product: product(),
      amount: 9_000_000,
      term: 24,
      taskTitle: "Запас",
      now: NOW,
    });

    expect(form.requestedAmount).toBe(5_000_000);
    expect(form.requestedTermMonths).toBe(24);
    expect(form.needText).toBe("Запас");
    expect(form.fundsNeededBy).toBe("2026-11-08");
  });

  test("falls back to the first allowed term", () => {
    expect(buildInitialForm({ product: product(), term: 18, now: NOW }).requestedTermMonths).toBe(
      6,
    );
  });

  test("adds product specific defaults", () => {
    const line = product({
      family: "line",
      hasAnnuity: false,
      secured: true,
      extraFields: [
        "collateral_available",
        "collateral_type",
        "estimated_collateral_value",
        "tranche_term_months",
      ],
    });
    const form = buildInitialForm({ product: line, now: NOW });

    expect(form.collateralAvailable).toBe(true);
    expect(form.trancheTermMonths).toBe(3);
    expect(form.needText).toBeUndefined();
  });
});
