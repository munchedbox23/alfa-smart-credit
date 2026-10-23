import MiniCssExtractPlugin from "mini-css-extract-plugin";
import type { RuleSetRule } from "webpack";

import { buildSwcLoader } from "./lib";
import type { IBuildOptions } from "./types";

export function buildWebpackLoaders(options: IBuildOptions): RuleSetRule[] {
  const { isDevelopment } = options;

  return [
    buildSwcLoader(options),
    {
      test: /\.css$/i,
      use: [
        isDevelopment ? "style-loader" : MiniCssExtractPlugin.loader,
        {
          loader: "css-loader",
          options: {
            sourceMap: isDevelopment,
            modules: {
              auto: /\.module\.css$/i,
              namedExport: false,
              localIdentName: isDevelopment
                ? "[path][name]__[local]--[hash:base64:5]"
                : "[hash:base64:8]",
            },
          },
        },
      ],
    },
    {
      test: /\.svg$/i,
      oneOf: [
        { resourceQuery: /url/, type: "asset/resource" },
        { issuer: /\.[jt]sx?$/, use: [{ loader: "@svgr/webpack", options: { svgo: true } }] },
        { type: "asset/resource" },
      ],
    },
    {
      test: /\.(png|jpe?g|gif|webp|avif|ico)$/i,
      type: "asset",
      parser: { dataUrlCondition: { maxSize: 4096 } },
    },
    { test: /\.(woff2?|ttf|otf|eot|mp4|webm)$/i, type: "asset/resource" },
  ];
}
