import { pathsToModuleNameMapper } from "ts-jest";
import type {Config} from 'jest';
// @ts-ignore
import configOrig from "./tsconfig.json" with { type: "json" };


const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFilesAfterEnv: ['./jest.setup.ts'],
  transform: {
    "^.+\\.[jt]sx?$": [
      "ts-jest", 
      { 
        tsconfig: "tsconfig.test.json",
        // Ensures transformed ESM dependencies like regex-escape can be compiled to CJS
        diagnostics: true, 
      }
    ]
  },
  moduleDirectories: ["node_modules", "<rootDir>"],
  moduleNameMapper: pathsToModuleNameMapper(configOrig.compilerOptions.paths, {
      prefix: `<rootDir>/`
  }),
  transformIgnorePatterns: [
    "/node_modules/(?!())",
    '\\.pnp\\.[^\\/]+$',
  ],
};

export default config;