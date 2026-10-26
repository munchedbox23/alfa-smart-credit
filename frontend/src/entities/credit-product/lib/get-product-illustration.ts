import type { ICreditProduct, ProductIllustration } from "../model";

export function getProductIllustration({ family, secured }: ICreditProduct): ProductIllustration {
  switch (family) {
    case "line":
      return secured ? "lineSecured" : "line";
    case "overdraft":
      return "overdraft";
    case "card":
      return "card";
    default:
      return secured ? "secured" : "growth";
  }
}
