import CssMinimizerPlugin from "css-minimizer-webpack-plugin";
import path from "path";
import TerserPlugin from "terser-webpack-plugin";
import type { Configuration } from "webpack";

import { buildWebpackDevServer } from "./build-webpack-dev-server";
import { buildWebpackLoaders } from "./build-webpack-loaders";
import { buildWebpackPlugins } from "./build-webpack-plugins";
import { buildWebpackResolvers } from "./build-webpack-resolvers";
import type { IBuildOptions } from "./types";

export function buildWebpackConfig(options: IBuildOptions): Configuration {
  const { mode, paths, isDevelopment, isServe, apiUrl, apiProxyTarget } = options;

  return {
    mode,
    context: paths.root,
    target: ["web", "es2022"],
    entry: paths.entry,
    output: {
      path: paths.build,
      filename: isDevelopment ? "[name].js" : "[name].[contenthash:8].js",
      chunkFilename: isDevelopment ? "chunks/[name].js" : "chunks/[name].[contenthash:8].js",
      assetModuleFilename: "assets/[name].[contenthash:8][ext]",
      publicPath: "auto",
      uniqueName: "alfaSmartCredit",
      clean: true,
    },
    cache: {
      type: "filesystem",
      name: `${mode}-${isServe ? "serve" : "build"}`,
      cacheDirectory: path.resolve(paths.root, "node_modules/.cache/webpack"),
      version: JSON.stringify({ apiUrl, apiProxyTarget }),
      buildDependencies: {
        config: [
          paths.config,
          path.resolve(paths.root, "tsconfig.json"),
          path.resolve(paths.root, "package-lock.json"),
        ],
      },
    },
    optimization: {
      minimize: !isDevelopment,
      minimizer: isDevelopment
        ? []
        : [new TerserPlugin({ extractComments: false }), new CssMinimizerPlugin()],
      runtimeChunk: false,
      splitChunks: isDevelopment ? false : { chunks: "all" },
      moduleIds: isDevelopment ? "named" : "deterministic",
      chunkIds: isDevelopment ? "named" : "deterministic",
    },
    module: { rules: buildWebpackLoaders(options) },
    plugins: buildWebpackPlugins(options),
    resolve: buildWebpackResolvers(options),
    devServer: isDevelopment ? buildWebpackDevServer(options) : undefined,
    devtool: isDevelopment ? "eval-cheap-module-source-map" : false,
    watchOptions: { ignored: ["**/node_modules/**", "**/build/**", "**/coverage/**"] },
    stats: { preset: "minimal", timings: true },
    performance: { hints: isDevelopment ? false : "warning" },
  };
}
