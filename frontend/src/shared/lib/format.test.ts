import { formatClock } from "./format-clock";
import { formatLongDate } from "./format-date";
import { formatCompactMoney, formatRubles } from "./format-money";
import { formatMonths } from "./format-term";
import { pluralize } from "./plural";

describe("pluralize", () => {
  test.each([
    [1, "месяц"],
    [2, "месяца"],
    [5, "месяцев"],
    [11, "месяцев"],
    [21, "месяц"],
    [24, "месяца"],
    [112, "месяцев"],
  ])("%i → %s", (count, expected) => {
    expect(pluralize(count, ["месяц", "месяца", "месяцев"])).toBe(expected);
  });
});

describe("formatters", () => {
  test("terms", () => {
    expect(formatMonths(24)).toBe("24 месяца");
    expect(formatMonths(12)).toBe("12 месяцев");
  });

  test("money", () => {
    expect(formatRubles(1_200_000).replace(/\s/g, " ")).toBe("1 200 000 ₽");
    expect(formatCompactMoney(3_400_000, 1).replace(/\s/g, " ")).toBe("3,4 млн ₽");
    expect(formatCompactMoney(200_000).replace(/\s/g, " ")).toBe("200 тыс. ₽");
  });

  test("long date without the year suffix", () => {
    expect(formatLongDate("2026-11-10")).toBe("10 ноября 2026");
  });

  test("clock", () => {
    expect(formatClock(120)).toBe("02:00");
    expect(formatClock(1)).toBe("00:01");
    expect(formatClock(-5)).toBe("00:00");
  });
});
