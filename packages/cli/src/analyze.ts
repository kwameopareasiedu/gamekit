import { assertGameKitRootDir, getProjectPaths } from "@/utils";
import fs from "fs-extra";
import { relative, resolve } from "node:path";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import { rollup } from "rollup";
import { GameKitConfig } from "shared/gamekit-config";
import { ProjectInfo } from "@/types";
import { build } from "esbuild";

/** Analyzes the current gamekit project and returns a {@link ProjectInfo} representation */
export async function analyze(rootDir: string) {
  assertGameKitRootDir(rootDir);

  const {
    packageJsonFile,
    envFile,
    configFile,
    htmlFile,
    mainFile,
    publicDir,
    getWorkspaceConfigFile,
    runtimeDir,
  } = getProjectPaths(rootDir);

  const workspaceConfigFile = getWorkspaceConfigFile();

  if (!fs.existsSync(resolve(envFile))) throw `.env: file is missing`;
  if (!fs.existsSync(resolve(configFile))) throw `gamekit.config.ts: file is missing`;
  if (!fs.existsSync(resolve(htmlFile))) throw `src/index.html: file is missing`;

  const envContent = fs.readFileSync(envFile, { encoding: "utf-8" });
  const htmlContent = fs.readFileSync(htmlFile, { encoding: "utf-8" });

  const packageJson = fs.readJSONSync(packageJsonFile);
  const externalDeps = [
    ...Object.keys(packageJson.dependencies),
    ...Object.keys(packageJson.devDependencies),
  ];

  const config = await rollup({
    input: configFile,
    external: externalDeps,
    plugins: [nodeResolve(), commonjs(), typescript({ tsconfig: false })],
    treeshake: { moduleSideEffects: false },
    onwarn: (warning, defaultHandler) => {
      if (
        !warning.message.includes("allowImportingTsExtensions") &&
        !warning.message.includes("moduleResolution=node10")
      ) {
        defaultHandler(warning);
      }
    },
  })
    .then((bundle) => bundle.write({ file: workspaceConfigFile, format: "esm" }).then(() => bundle))
    .then((bundle) => bundle.close())
    .then(() => import(workspaceConfigFile).then((e) => e.default as GameKitConfig));

  fs.removeSync(workspaceConfigFile);

  const publicDirFiles = fs
    .readdirSync(publicDir, { recursive: true, encoding: "utf-8" })
    .map((path) => resolve(publicDir, path));

  const publicDirMTimeMs = publicDirFiles.reduce((lastChangeTime, path) => {
    return Math.max(fs.lstatSync(path).mtimeMs, lastChangeTime);
  }, 0);

  const moduleGraph = await build({
    entryPoints: [mainFile],
    bundle: true,
    write: false,
    metafile: true,
  });

  const importGraph = Object.keys(moduleGraph.metafile!.inputs)
    .filter((path) => !path.includes("node_modules") && !path.includes("../"))
    .map((path) => relative(runtimeDir, resolve(rootDir, path)));

  const projectInfo: ProjectInfo = {
    env: envContent,
    html: htmlContent,
    publicDirMTimeMs,
    moduleGraph: importGraph,
    config,
  };

  return projectInfo;
}
