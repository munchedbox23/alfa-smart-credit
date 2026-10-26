import { CABINET_BASE_PATH, PRIVACY_PATH } from "@shared/routes";
import { PagesEnums } from "@shared/types";

export const ROUTER_PATHS: Record<PagesEnums, string> = {
  [PagesEnums.MAIN]: "/",
  [PagesEnums.ENTREPRENEUR_CABINET]: CABINET_BASE_PATH,
  [PagesEnums.BANK_CABINET]: "/bank",
  [PagesEnums.LOGIN]: "/login",
  [PagesEnums.INVITATION]: "/invitation",
  [PagesEnums.PRIVACY]: PRIVACY_PATH,
  [PagesEnums.NOT_FOUND]: "*",
};
