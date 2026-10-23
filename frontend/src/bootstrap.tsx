import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AppRoot } from "@app";

const container = document.getElementById("root");
if (!container) {
  throw new Error("не найден корень приложения");
}

createRoot(container).render(
  <StrictMode>
    <AppRoot />
  </StrictMode>,
);
