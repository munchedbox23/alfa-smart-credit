/** @type {import("jest").Config} */
module.exports = {
  rootDir: "../..",
  clearMocks: true,
  globals: { __API_URL__: "/api", __IS_DEV__: false },
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/src/**/*.test.{ts,tsx}", "<rootDir>/src/**/*.spec.{ts,tsx}"],
  setupFilesAfterEnv: ["<rootDir>/config/jest/setup-jest.ts"],
  transform: {
    "^.+\\.[jt]sx?$": [
      "@swc/jest",
      {
        jsc: {
          target: "es2022",
          parser: { syntax: "typescript", tsx: true },
          transform: { react: { runtime: "automatic" } },
        },
        module: { type: "commonjs" },
        sourceMaps: "inline",
      },
    ],
  },

  transformIgnorePatterns: ["/node_modules/(?!uuid/)"],
  moduleNameMapper: {
    "\\.module\\.css$": "identity-obj-proxy",
    "\\.css$": "<rootDir>/config/jest/styleMock.cjs",
    "\\.svg\\?url$": "<rootDir>/config/jest/fileMock.cjs",
    "\\.svg$": "<rootDir>/config/jest/jestEmptyComponent.tsx",
    "\\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|mp4|webm)$":
      "<rootDir>/config/jest/fileMock.cjs",
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@app(?:/(.*))?$": "<rootDir>/src/app/$1",
    "^@pages(?:/(.*))?$": "<rootDir>/src/pages/$1",
    "^@widgets(?:/(.*))?$": "<rootDir>/src/widgets/$1",
    "^@features(?:/(.*))?$": "<rootDir>/src/features/$1",
    "^@entities(?:/(.*))?$": "<rootDir>/src/entities/$1",
    "^@shared(?:/(.*))?$": "<rootDir>/src/shared/$1",
  },
  coverageDirectory: "coverage",
  coverageProvider: "v8",
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/index.tsx",
    "!src/bootstrap.tsx",
  ],
  testPathIgnorePatterns: ["/node_modules/", "/build/"],
};
