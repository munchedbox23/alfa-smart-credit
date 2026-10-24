import ReactRefreshWebpackPlugin from "@pmmmwh/react-refresh-webpack-plugin";
import ForkTsCheckerWebpackPlugin from "fork-ts-checker-webpack-plugin";
import HtmlWebpackPlugin from "html-webpack-plugin";
import MiniCssExtractPlugin from "mini-css-extract-plugin";
import webpack, { type WebpackPluginInstance } from "webpack";
import { BundleAnalyzerPlugin } from "webpack-bundle-analyzer";

import { buildModuleFederationPlugin } from "./module-federation.config";
import type { IBuildOptions } from "./types";

export function buildWebpackPlugins(options: IBuildOptions): WebpackPluginInstance[] {
  const { isDevelopment, isServe, paths, apiUrl, analyze } = options;

  const plugins: WebpackPluginInstance[] = [
    new HtmlWebpackPlugin({
      template: paths.html,
      favicon: `${paths.src}/shared/assets/icons/favicon.svg`,
      publicPath: "/",
    }),
    new webpack.DefinePlugin({
      __IS_DEV__: JSON.stringify(isDevelopment),
      __API_URL__: JSON.stringify(apiUrl),
    }),
    buildModuleFederationPlugin(),
    new ForkTsCheckerWebpackPlugin({
      async: isDevelopment,
      typescript: {
        configFile: `${paths.root}/tsconfig.json`,
        diagnosticOptions: { semantic: true, syntactic: true },
        mode: "readonly",
      },
    }),
  ];

  if (isDevelopment && isServe) {
    plugins.push(new ReactRefreshWebpackPlugin({ overlay: false }));
  }

  if (!isDevelopment) {
    plugins.push(
      new MiniCssExtractPlugin({
        filename: "css/[name].[contenthash:8].css",
        chunkFilename: "css/[name].[contenthash:8].css",
      }),
    );
  }

  if (analyze) {
    plugins.push(
      new BundleAnalyzerPlugin({
        analyzerMode: "static",
        reportFilename: "bundle-report.html",
        openAnalyzer: false,
      }),
    );
  }

  return plugins;
}
