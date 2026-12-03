import { assertGameKitRootDir, getProjectPaths, info } from "@/cli/utils";
import { compile } from "@/cli/compile";
import { packageManagers } from "shared/package-manager";
import { spawn } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { lstatSync, readdirSync, rmSync } from "fs-extra";
import AdmZip from "adm-zip";

/** Builds a GameKit project for deployment */
export default async function build(rootDir: string) {
  assertGameKitRootDir(rootDir);

  const [projectInfo] = await compile(rootDir);
  const { runtimeDir } = getProjectPaths(rootDir);
  const packageManager = packageManagers[projectInfo.config.packageManager];
  const distDir = `${runtimeDir}/dist/web`;

  rmSync(distDir, { recursive: true, force: true });

  await new Promise((resolve, reject) => {
    spawn(packageManager.commands.run, ["build"], { cwd: runtimeDir, stdio: "inherit" })
      .on("error", (err) => reject(err))
      .on("exit", async (exitCode) => {
        if (exitCode === 0) {
          const entries = readdirSync(distDir, { recursive: true, encoding: "utf-8" })
            .map((entry) => join(distDir, entry))
            .filter((entry) => lstatSync(entry).isFile());

          const archive = new AdmZip();
          const archiveName = `${projectInfo.config.projectName.toLowerCase().replace(/\s/, "-")}-${projectInfo.version}-web.zip`;
          const archivePath = join(distDir, archiveName);

          for (const entry of entries) {
            archive.addLocalFile(entry, relative(distDir, dirname(entry)));
          }

          await archive.writeZipPromise(archivePath);

          info(`built ${projectInfo.config.projectName}: ${relative(rootDir, distDir)}`);
          resolve(null);
        } else {
          reject(new Error("build failed"));
        }
      });
  });

  return projectInfo;
}
