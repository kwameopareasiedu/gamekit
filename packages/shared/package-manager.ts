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
