import { container } from "webpack";

import { dependencies } from "../../package.json";

export const federationExposes: Record<string, string> = {};

export function buildModuleFederationPlugin() {
  return new container.ModuleFederationPlugin({
    name: "alfaSmartCredit",
    filename: "remoteEntry.js",
    exposes: federationExposes,
    shared: {
      "styled-components": {
        singleton: true,
        requiredVersion: dependencies["styled-components"],
      },
      react: { singleton: true, requiredVersion: dependencies.react },
      "react-dom": { singleton: true, requiredVersion: dependencies["react-dom"] },
      "react-dom/client": {
        singleton: true,
        packageName: "react-dom",
        requiredVersion: dependencies["react-dom"],
      },
    },
  });
}
