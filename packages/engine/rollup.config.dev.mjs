import { defineConfig } from "rollup";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import { typescriptPaths } from "rollup-plugin-typescript-paths";
import { relative, resolve } from "node:path";
import { dts } from "rollup-plugin-dts";
import fs from "fs-extra";

const packageInfo = JSON.parse(fs.readFileSync("package.json", { encoding: "utf-8" }));

const engineSourcesMap = fs
  .readdirSync(resolve("src"), { recursive: true, encoding: "utf-8" })
  .filter((filename) => {
    return !filename.startsWith("cli") && fs.lstatSync(resolve("src", filename)).isFile();
  })
  .reduce((map, entry) => {
    const key = entry.split(".")[0];
    return { ...map, [key]: relative(process.cwd(), resolve("src", entry)) };
  }, {});

// const cliSourcesMap = fs
//   .readdirSync(resolve("src/cli"), { encoding: "utf-8" })
//   .filter((filename) => fs.lstatSync(resolve("src/cli", filename)).isFile())
//   .reduce((map, entry) => {
//     const key = entry.split(".")[0];
//     return { ...map, [key]: relative(process.cwd(), resolve("src/cli", entry)) };
//   }, {});

export default defineConfig([
  {
    input: engineSourcesMap,
    output: { dir: "dist", format: "esm" },
    plugins: [nodeResolve(), commonjs(), typescript(), typescriptPaths()],
    treeshake: { moduleSideEffects: false },
  },
  {
    input: engineSourcesMap,
    output: { dir: "dist" },
    plugins: [typescript(), dts()],
    treeshake: { moduleSideEffects: false },
  },
  {
    input: "src/cli/index.ts",
    output: { file: "bin/index.cjs", format: "commonjs" },
    plugins: [nodeResolve(), commonjs(), typescript(), typescriptPaths()],
    treeshake: { moduleSideEffects: false },
    external: [
      ...Object.keys(packageInfo.dependencies),
      ...Object.keys(packageInfo.devDependencies),
    ].map((dep) => new RegExp(`${dep}.+`)),
  },
]);
