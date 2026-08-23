import { format, Options } from "prettier";
import { extname, resolve } from "node:path";
import fs from "fs-extra";
import chalk from "chalk";
import { FileTree } from "@/types";
import { PackageManager, PackageManagerName } from "shared/package-manager";

export const packageManagers: Record<PackageManagerName, PackageManager> = {
  [PackageManagerName.YARN]: {
    name: PackageManagerName.YARN,
    commands: { run: "yarn", version: "yarn -v" },
    postInitSteps: ["yarn install", "yarn dev"],
  },
  [PackageManagerName.NPM]: {
    name: PackageManagerName.NPM,
    commands: { run: "npm run", version: "npm -v" },
    postInitSteps: ["npm install", "npm run dev"],
  },
};

/** Ensures that the given `dir` is a GameKit project or throws an error */
export function assertGameKitRootDir(dir: string) {
  const { configFile } = getProjectPaths(dir);

  if (!fs.existsSync(configFile)) throw `${dir}: directory is not a gamekit project`;
}

/** Returns relevant file paths of a GameKit project */
export function getProjectPaths(rootDir: string) {
  // prettier-ignore
  return {
    packageJsonFile: resolve(rootDir, "package.json"),
    envFile: resolve(rootDir, ".env"),
    configFile: resolve(rootDir, "gamekit.config.ts"),
    srcDir: resolve(rootDir, "src"),
    htmlFile: resolve(rootDir, "src/index.html"),
    mainFile: resolve(rootDir, "src/main.ts"),
    publicDir: resolve(rootDir, "src/public"),
    workspaceDir: resolve(rootDir, "gamekit"),
    workspaceEnvTypesFile: resolve(rootDir, "gamekit/env.d.ts"),
    getWorkspaceConfigFile: () => resolve(rootDir, `gamekit/gamekit.config.${Math.random().toString().split(".")[1]}.mjs`),
    runtimeDir: resolve(rootDir, "gamekit/runtime"),
    runtimeEnvFile: resolve(rootDir, "gamekit/runtime/.env"),
    runtimeHtmlFile: resolve(rootDir, "gamekit/runtime/index.html"),
    runtimePublicDir: resolve(rootDir, "gamekit/runtime/public"),
  };
}

/** Returns configuration for the [Prettier](https://prettier.io) for consistent code formatting */
export function getPrettierConfig(args: { filePath: string }): Options {
  return {
    filepath: args.filePath,
    tabWidth: 2,
    useTabs: false,
    printWidth: 80,
    singleQuote: false,
    jsxSingleQuote: false,
    trailingComma: "all",
    semi: true,
    bracketSameLine: true,
    arrowParens: "always",
  };
}

/**
 * Writes the given `FileTree` object to the file system, formatting each file according to its
 * extension and overwriting existing files.
 */
export async function writeFileTree(rootDir: string, tree: FileTree) {
  for (const relativePath in tree) {
    const absPath = resolve(rootDir, relativePath);
    const output = tree[relativePath];
    const outputExt = output.extension === null ? null : output.extension || extname(absPath);
    const formattedContent = !outputExt
      ? output.content
      : await format(
          output.content,
          getPrettierConfig({ filePath: `a.${outputExt}`.replaceAll("..", ".") }),
        );

    fs.ensureFileSync(absPath);
    fs.writeFileSync(absPath, Buffer.from(formattedContent, "utf-8"));
  }
}

/** Parses the message from an error object */
export function parseErrorMessage(err: unknown) {
  if (typeof err === "string") return err;
  else if (typeof err === "object") return (err as Record<string, string>).message;
  else return (err as object).toString();
}

/**
 * Custom info logger, which formats with the
 * [chalk](https://github.com/chalk/chalk?tab=readme#) library
 */
export function info(msg: string, ...args: unknown[]) {
  console.log(`${chalk.green.bold("gamekit")}: ${chalk.green(msg)}`, ...args);
}

/**
 * Custom info logger, which formats with the
 * [chalk](https://github.com/chalk/chalk?tab=readme#) library
 */
export function warn(msg: unknown, ...args: unknown[]) {
  console.log(`${chalk.yellow.bold("gamekit")}: ${chalk.yellow(msg)}`, ...args);
}

/**
 * Custom info logger, which formats with the
 * [chalk](https://github.com/chalk/chalk?tab=readme#) library
 */
export function error(msg: unknown, ...args: unknown[]) {
  console.log(`${chalk.red.bold("gamekit")}: ${chalk.red(msg)}`, ...args);
}

/** Returns the ASCII art for GameKit */
export function getGameKitAsciiArt() {
  return ` ██████╗
██╔════╝   █████╗  ███╗   ███╗ ███████╗ ██╗  ██╗ ██╗ ████████╗
██║  ███╗ ███████║ ██╔████╔██║ █████╗   █████╔╝  ██║    ██║   
╚██████╔╝ ██║  ██║ ██║ ╚═╝ ██║ ███████╗ ██║  ██╗ ██║    ██║   
 ╚═════╝  ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚══════╝ ╚═╝  ╚═╝ ╚═╝    ╚═╝`;
}
