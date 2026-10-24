import path from "path";
import type { ResolveOptions } from "webpack";

import type { IBuildOptions } from "./types";

export function buildWebpackResolvers({ paths }: IBuildOptions): ResolveOptions {
  return {
    extensions: [".tsx", ".ts", ".jsx", ".js", ".json"],
    alias: {
      "@": paths.src,
      "@app": path.resolve(paths.src, "app"),
      "@pages": path.resolve(paths.src, "pages"),
      "@widgets": path.resolve(paths.src, "widgets"),
      "@features": path.resolve(paths.src, "features"),
      "@entities": path.resolve(paths.src, "entities"),
      "@shared": path.resolve(paths.src, "shared"),
    },
  };
}
