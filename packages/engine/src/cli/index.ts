#!/usr/bin/env node

import { basename, isAbsolute, relative, resolve } from "node:path";
import { PackageManagerName, packageManagers } from "shared/package-manager";
import { error, getGameKitAsciiArt, info, parseErrorMessage } from "@/cli/utils";
import { input, select } from "@inquirer/prompts";
import { Command } from "commander";
import fs from "fs-extra";
import { init } from "@/cli/init";
import { compile } from "@/cli/compile";
import { run } from "@/cli/run";
import build from "@/cli/build";

const packageInfo = JSON.parse(
  fs.readFileSync(resolve(__dirname, "../package.json"), { encoding: "utf-8" }),
);

const cli = new Command("gamekit");
cli.description(packageInfo.description);
cli.version(packageInfo.version, "-v, --version");
cli.addHelpText("beforeAll", getGameKitAsciiArt());

cli
  .command("init <rootDir>")
  .description("Initialize a GameKit project")
  .action(async (_rootDir) => {
    try {
      console.log(getGameKitAsciiArt());

      const rootDir = isAbsolute(_rootDir) ? _rootDir : resolve(process.cwd(), _rootDir);

      const projectName = await input({
        message: "Name:",
        default: basename(rootDir),
        pattern: /^[a-z0-9-_]{1,214}$/,
      });
      const projectDescription = await input({ message: "Description:" });
      const projectVersion = await input({ message: "Version:", default: "0.1.0" });
      const projectAuthor = await input({ message: "Author:" });
      const packageManagerName = await select({
        message: "Package Manager",
        choices: Object.values(PackageManagerName).map((name) => ({ name, value: name })),
      });

      await init(rootDir, {
        projectName,
        projectDescription,
        projectVersion,
        projectAuthor,
        packageManagerName,
      });

      const nextSteps = [];
      const relativeRootDir = relative(process.cwd(), rootDir);
      const packageManager = packageManagers[packageManagerName];

      if (relativeRootDir) nextSteps.push(`cd ${relativeRootDir}`);
      nextSteps.push(...packageManager.postInitSteps);

      info("Next steps");

      for (let i = 0; i < nextSteps.length; i++) {
        const step = nextSteps[i];
        info(`${i + 1}. ${step}`);
      }
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli
  .command("compile")
  .description("Compile a GameKit project")
  .action(async () => {
    try {
      await compile(process.cwd());
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli
  .command("run")
  .description("Run the dev server of a GameKit project")
  .action(async () => {
    try {
      await run(process.cwd());
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli
  .command("build")
  .description("Builds a GameKit project for deployment")
  .action(async () => {
    try {
      await build(process.cwd());
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli.parse(process.argv);
