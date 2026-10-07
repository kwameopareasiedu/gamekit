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

export const packageManagers: Record<`${PackageManagerName}`, PackageManager> = {
  [PackageManagerName.YARN]: {
    name: PackageManagerName.YARN,
    commands: { run: "yarn", version: "yarn -v" },
    postInitSteps: ["yarn install", "yarn dev"],
  },
  [PackageManagerName.NPM]: {
    name: PackageManagerName.NPM,
    commands: { run: "npm run", version: "npm -v" },
    postInitSteps: ["npm install", "npm run dev"],
  },
};
