import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AppRoot, createAppRouter } from "@app";
import "@app/styles/index.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("не найден корень приложения");
}

const router = createAppRouter();

createRoot(container).render(
  <StrictMode>
    <AppRoot router={router} />
  </StrictMode>,
);
