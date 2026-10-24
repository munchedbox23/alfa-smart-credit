import type { RuleSetRule } from "webpack";

import type { IBuildOptions } from "../types";

export function buildSwcLoader({ paths, isDevelopment, isServe }: IBuildOptions): RuleSetRule {
  return {
    test: /\.[jt]sx?$/,
    include: paths.src,
    use: {
      loader: "swc-loader",
      options: {
        swcrc: false,
        sourceMaps: isDevelopment,
        jsc: {
          target: "es2022",
          parser: { syntax: "typescript", tsx: true },
          transform: {
            react: {
              runtime: "automatic",
              development: isDevelopment,
              refresh: isDevelopment && isServe,
            },
          },
        },
      },
    },
  };
}
