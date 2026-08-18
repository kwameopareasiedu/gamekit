#!/usr/bin/env node

import { error, getGameKitAsciiArt, info, packageManagers, parseErrorMessage } from "@/utils";
import { basename, isAbsolute, relative, resolve } from "node:path";
import { Command } from "commander";
import fs from "fs-extra";
import { input, select } from "@inquirer/prompts";
import { PackageManagerName } from "@/types";
import { init } from "@/init";
import { analyze } from "@/analyze";
import { update } from "@/update";

const packageInfo = JSON.parse(
  fs.readFileSync(resolve(__dirname, "../package.json"), { encoding: "utf-8" }),
);

const cli = new Command("gamekit");
cli.description(packageInfo.description);
cli.version(packageInfo.version, "-v");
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
  .command("analyze")
  .description("Analyzes a GameKit project")
  .action(async () => {
    try {
      const info = await analyze(process.cwd())
      console.log(info);
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli
  .command("update")
  .description("Run an update pass on a GameKit project")
  .action(async () => {
    try {
      const info = await analyze(process.cwd());
      await update(process.cwd(), info);
    } catch (err) {
      error(parseErrorMessage(err));
      process.exit(-1);
    }
  });

cli.parse(process.argv);
