import { GameKitConfig } from "shared/gamekit-config";

export type FileNode = { content: string; extension?: string | null };
export type FileTree = { [path: string]: FileNode };

export enum PackageManagerName {
  NPM = "npm",
  YARN = "yarn",
}

export interface PackageManager {
  name: PackageManagerName;
  commands: {
    run: string;
    version: string;
  };
  postInitSteps: string[];
}

export interface ProjectInfo {
  env: string;
  html: string;
  config: GameKitConfig
}
