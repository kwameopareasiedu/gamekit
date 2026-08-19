import { defineConfig } from "rollup";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import { typescriptPaths } from "rollup-plugin-typescript-paths";
import { basename, resolve, relative } from "node:path";
import { dts } from "rollup-plugin-dts";
import fs from "fs-extra";

fs.removeSync(resolve("dist"));

const sourceInput = fs
  .readdirSync(resolve("src"), { recursive: true, encoding: "utf-8" })
  .map((filename) => resolve("src", filename))
  .filter((filepath) => fs.lstatSync(filepath).isFile())
  .reduce((map, entry) => {
    const filename = basename(entry).split(".")[0];
    return { ...map, [filename]: relative(process.cwd(), entry) };
  }, {});

export default defineConfig([
  {
    input: sourceInput,
    output: { dir: "dist", format: "esm" },
    plugins: [nodeResolve(), commonjs(), typescript(), typescriptPaths()],
    treeshake: { moduleSideEffects: false },
  },
  {
    input: sourceInput,
    output: { dir: "dist" },
    plugins: [typescript(), dts()],
    treeshake: { moduleSideEffects: false },
  },
]);
