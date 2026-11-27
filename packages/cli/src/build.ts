import { assertGameKitRootDir, getProjectPaths, info } from "@/utils";
import { compile } from "@/compile";
import { packageManagers } from "shared/package-manager";
import { spawn } from "node:child_process";
import { relative } from "node:path";

/** Builds a GameKit project for deployment */
export default async function build(rootDir: string) {
  assertGameKitRootDir(rootDir);

  const [projectInfo] = await compile(rootDir);
  const { runtimeDir } = getProjectPaths(rootDir);
  const packageManager = packageManagers[projectInfo.config.packageManager];

  await new Promise((resolve, reject) => {
    spawn(packageManager.commands.run, ["build"], { cwd: runtimeDir, stdio: "inherit" })
      .on("error", (err) => reject(err))
      .on("exit", (exitCode) => {
        if (exitCode === 0) {
          const distDir = `${runtimeDir}/dist/web`;
          info(`built ${projectInfo.config.projectName}: ${relative(rootDir, distDir)}`);
          resolve(null);
        } else {
          reject(new Error("build failed"));
        }
      });
  });

  return projectInfo;
}
