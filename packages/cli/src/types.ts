import { GameKitConfig } from "shared/gamekit-config";

export type FileNode = { content: string; extension?: string | null };
export type FileTree = { [path: string]: FileNode };

export interface ProjectInfo {
  env: string;
  html: string;
  config: GameKitConfig
  publicDirMTimeMs: number,
  moduleGraph: string[]
}

export type ProjectUpdate =
  | { type: "create-runtime" }
  | { type: "update-config" }
  | { type: "update-env" }
  | { type: "update-html" }
  | { type: "update-public-dir" }
  | { type: "update-hmr-config" };
