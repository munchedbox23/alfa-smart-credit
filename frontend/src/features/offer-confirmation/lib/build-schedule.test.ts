import { buildSchedule } from "./build-schedule";

describe("buildSchedule", () => {
  test("repays the whole amount by the last month", () => {
    const rows = buildSchedule(1_000_000, 24, 20);

    expect(rows).toHaveLength(24);
    expect(rows[rows.length - 1].balance).toBe(0);
    expect(rows.reduce((sum, row) => sum + row.principal, 0)).toBeCloseTo(1_000_000, 2);
  });

  test("matches the reference annuity payment", () => {
    expect(buildSchedule(1_000_000, 24, 20)[0].payment).toBe(50_895.8);
  });

  test("handles a zero rate", () => {
    const rows = buildSchedule(120_000, 12, 0);

    expect(rows[0].payment).toBe(10_000);
    expect(rows.every((row) => row.interest === 0)).toBe(true);
  });

  test("returns nothing for invalid input", () => {
    expect(buildSchedule(0, 12, 10)).toEqual([]);
    expect(buildSchedule(1000, 0, 10)).toEqual([]);
  });
});
