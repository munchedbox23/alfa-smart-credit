import dotenv from "dotenv";
import path from "path";
import type { Configuration } from "webpack";

import { buildWebpackConfig } from "./config/webpack";
import type { BuildMode, IBuildEnv, IBuildPaths } from "./config/webpack";

export default (env: IBuildEnv = {}, argv: { mode?: BuildMode } = {}): Configuration => {
  dotenv.config({ path: path.resolve(__dirname, ".env"), quiet: true });

  const mode = (env.mode ?? argv.mode ?? process.env.NODE_ENV) as BuildMode;

  const port = Number(env.port ?? process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  const apiProxyTarget =
    env.apiProxyTarget ?? process.env.API_PROXY_TARGET ?? "http://localhost:8080";
  const proxyUrl = new URL(apiProxyTarget);
  if (proxyUrl.protocol !== "http:" && proxyUrl.protocol !== "https:") {
    throw new Error("API_PROXY_TARGET must be an HTTP(S) URL");
  }

  const paths: IBuildPaths = {
    root: __dirname,
    src: path.resolve(__dirname, "src"),
    public: path.resolve(__dirname, "public"),
    entry: path.resolve(__dirname, "src/index.tsx"),
    build: path.resolve(__dirname, "build"),
    html: path.resolve(__dirname, "src/index.html.ejs"),
    config: path.resolve(__dirname, "webpack.config.ts"),
  };

  return buildWebpackConfig({
    mode,
    paths,
    port,
    isDevelopment: mode === "development",
    isServe: env.WEBPACK_SERVE === true,
    apiUrl: env.apiUrl ?? process.env.API_URL ?? "/api",
    apiProxyTarget,
    analyze: env.analyze === true || env.analyze === "true",
  });
};
