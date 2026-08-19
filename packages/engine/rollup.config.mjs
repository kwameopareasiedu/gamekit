import { defineConfig } from "rollup";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import { typescriptPaths } from "rollup-plugin-typescript-paths";
import { resolve } from "node:path";
import { dts } from "rollup-plugin-dts";
import fs from "fs-extra";

const __dirname = import.meta.dirname;

const sourcePaths = fs
  .readdirSync(resolve(__dirname, "src"), { recursive: true, encoding: "utf-8" })
  .map((filename) => resolve(__dirname, "src", filename))
  .filter((filepath) => fs.lstatSync(filepath).isFile());

export default defineConfig([
  ...sourcePaths.map((sourcePath) => ({
    input: sourcePath,
    output: { dir: "dist", format: "esm" },
    plugins: [nodeResolve(), commonjs(), typescript(), typescriptPaths()],
    treeshake: { moduleSideEffects: false },
  })),
  ...sourcePaths.map((sourcePath) => ({
    input: sourcePath,
    output: { dir: "dist" },
    plugins: [typescript(), dts()],
    treeshake: { moduleSideEffects: false },
    external: false,
  })),
]);
