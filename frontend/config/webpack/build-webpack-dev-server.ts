import type { Configuration as DevServerConfiguration } from "webpack-dev-server";

import type { IBuildOptions } from "./types";

export function buildWebpackDevServer({
  paths,
  port,
  apiProxyTarget,
}: IBuildOptions): DevServerConfiguration {
  return {
    host: "localhost",
    port,
    hot: true,
    historyApiFallback: true,
    static: { directory: paths.public, watch: false },
    open: false,
    client: { overlay: { errors: true, warnings: false } },
    proxy: [{ context: ["/api"], target: apiProxyTarget, changeOrigin: true }],
  };
}
