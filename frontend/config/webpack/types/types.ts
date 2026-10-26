export type BuildMode = "development" | "production";

export interface IBuildPaths {
  root: string;
  src: string;
  html: string;
  public: string;
  entry: string;
  build: string;
  config: string;
}

export interface IBuildEnv {
  WEBPACK_SERVE?: boolean;
  port?: string | number;
  mode?: BuildMode;
  apiUrl?: string;
  apiProxyTarget?: string;
  analyze?: string | boolean;
}

export interface IBuildOptions {
  mode: BuildMode;
  paths: IBuildPaths;
  isDevelopment: boolean;
  isServe: boolean;
  port: number;
  apiUrl: string;
  apiProxyTarget: string;
  analyze: boolean;
}
