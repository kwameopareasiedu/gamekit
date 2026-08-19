import { PackageManagerName } from "./package-manager";

export interface GameKitConfig {
  packageManager: {
    name: `${PackageManagerName}`;
    version: string;
  };
}
