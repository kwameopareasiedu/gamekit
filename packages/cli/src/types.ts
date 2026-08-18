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
