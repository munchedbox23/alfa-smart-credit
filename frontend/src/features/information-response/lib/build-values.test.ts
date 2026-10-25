import { buildResponseBody } from "./build-values";

describe("buildResponseBody", () => {
  test("money goes to the API in kopecks as a string", () => {
    expect(
      buildResponseBody(["monthly_operating_expenses"], { monthly_operating_expenses: "1400000" }),
    ).toEqual({
      monthly_operating_expenses: "140000000",
    });
  });

  test("lists are split and month numbers become integers", () => {
    expect(
      buildResponseBody(["sales_channels", "peak_months"], {
        sales_channels: "розница, интернет",
        peak_months: "11; 12",
      }),
    ).toEqual({
      sales_channels: ["розница", "интернет"],
      peak_months: [11, 12],
    });
  });

  test("ignores empty and unknown fields", () => {
    expect(
      buildResponseBody(["actual_activity", "nope"], { actual_activity: "", nope: "x" }),
    ).toEqual({});
  });

  test("keeps booleans", () => {
    expect(buildResponseBody(["collateral_available"], { collateral_available: false })).toEqual({
      collateral_available: false,
    });
  });
});
