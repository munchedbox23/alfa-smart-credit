import { PagesEnums } from "@shared/types";

export const ROUTER_PATHS: Record<PagesEnums, string> = {
  [PagesEnums.MAIN]: "/",
  [PagesEnums.ENTREPRENEUR_CABINET]: "/cabinet",
  [PagesEnums.BANK_CABINET]: "/bank",
  [PagesEnums.LOGIN]: "/login",
  [PagesEnums.PRIVACY]: "/privacy",
  [PagesEnums.NOT_FOUND]: "*",
};
