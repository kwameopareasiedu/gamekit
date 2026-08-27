import { GameKitConfig } from "shared/gamekit-config";

export type FileNode = { content: string; extension?: string | null; temp?: boolean };
export type FileTree = { [path: string]: FileNode };

export interface ProjectInfo {
  env: string;
  html: string;
  config: GameKitConfig;
  publicDirMTimeMs: number;
}

export type ProjectUpdate =
  | { type: "create-runtime" }
  | { type: "update-config" }
  | { type: "update-env" }
  | { type: "update-html" }
  | { type: "update-public-dir" };
