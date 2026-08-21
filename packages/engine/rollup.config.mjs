import { defineConfig } from "rollup";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import { typescriptPaths } from "rollup-plugin-typescript-paths";
import { resolve, relative } from "node:path";
import { dts } from "rollup-plugin-dts";
import fs from "fs-extra";

fs.removeSync(resolve("dist"));

const sourceInput = fs
  .readdirSync(resolve("src"), { recursive: true, encoding: "utf-8" })
  .filter((filename) => fs.lstatSync(resolve("src", filename)).isFile())
  .reduce((map, entry) => {
    const key = entry.split(".")[0];
    return { ...map, [key]: relative(process.cwd(), resolve("src", entry)) };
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
