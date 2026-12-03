import { packageManagers } from "shared/package-manager";
import { assertGameKitRootDir, error, getProjectPaths, info } from "@/cli/utils";
import { spawn } from "node:child_process";
import { relative } from "node:path";
import { compile } from "@/cli/compile";
import { ProjectUpdate } from "@/cli/types";
import kill from "tree-kill";
import chokidar from "chokidar";

type ProjectUpdateType = ProjectUpdate["type"];

/** Starts and maintains the gamekit dev server */
export async function run(rootDir: string) {
  assertGameKitRootDir(rootDir);

  let [projectInfo] = await compile(rootDir);
  const { configFile, srcDir, envFile, runtimeDir } = getProjectPaths(rootDir);
  const packageManager = packageManagers[projectInfo.config.packageManager];
  const cmd = `${packageManager.commands.run} dev`;
  const cmdName = cmd.split(" ")[0];
  const cmdOpts = cmd.split(" ").slice(1);
  let runtimeDevProc = spawn(cmdName, cmdOpts, { cwd: runtimeDir, stdio: "inherit" });
  let changeDebounceTimer: NodeJS.Timeout | null = null;
  let stopping = false;

  const handleChange = async (path: string, eventName: string) => {
    if (stopping) return;

    if (changeDebounceTimer) clearTimeout(changeDebounceTimer);

    changeDebounceTimer = setTimeout(async () => {
      try {
        info(`${eventName}: ${relative(srcDir, path)}`);
        const [newProjectInfo, projectUpdates] = await compile(rootDir, projectInfo);
        projectInfo = newProjectInfo;

        const restartRuntimeDevProc = projectUpdates.some((update) => {
          return (["update-config", "update-env"] as ProjectUpdateType[]).includes(update.type);
        });

        if (restartRuntimeDevProc) {
          info("restarting dev server");
          kill(runtimeDevProc.pid!);
          await new Promise((resolve) => setTimeout(resolve, 500));

          runtimeDevProc = spawn(cmdName, cmdOpts, { cwd: runtimeDir, stdio: "inherit" });
        }
      } catch (err) {
        error(err);
      }
    }, 250);
  };

  const fileWatcher = chokidar
    .watch([configFile, envFile, srcDir], {
      persistent: true,
      awaitWriteFinish: { stabilityThreshold: 100 },
    })
    .on("ready", () => info("watching [gamekit.config.ts, .env, ./src/*]"))
    .on("error", (err) => error(`error: ${err}`))
    .on("add", async (path) => await handleChange(path, "new-file"))
    .on("change", async (path) => await handleChange(path, "change"))
    .on("unlink", async (path) => await handleChange(path, "delete-file"));

  process.on("SIGINT", async () => {
    if (!stopping) {
      stopping = true;
      info("SIGINT received; terminating dev server");
      kill(runtimeDevProc.pid!);
      await fileWatcher.close();
      await new Promise((resolve) => setTimeout(resolve, 500));
      info("terminated dev server");
    } else info("SIGINT received; terminating dev server");
  });

  info("dev server started");
}
