import { ProjectInfo } from "@/cli/types";
import { assertGameKitRootDir, getProjectPaths, info } from "@/cli/utils";
import { analyze } from "@/cli/analyze";
import { update } from "@/cli/update";
import { relative } from "node:path";

/** Compiles a GameKit project */
export async function compile(rootDir: string, prevProjectInfo?: ProjectInfo) {
  assertGameKitRootDir(rootDir);

  const { runtimeDir } = getProjectPaths(rootDir);
  const projectInfo = await analyze(rootDir);
  const projectUpdates = await update(rootDir, projectInfo, prevProjectInfo);
  info(`compiled project to ${relative(rootDir, runtimeDir)} in ${projectUpdates.length} steps`);

  return [projectInfo, projectUpdates] as const;
}
