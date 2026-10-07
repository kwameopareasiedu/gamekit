import { PackageManagerName } from "./package-manager";

export interface GameKitConfig {
  /** The name which goes into the `<title>` tag of your web page */
  projectName: string;
  /** The preferred package managed name  */
  packageManager: `${PackageManagerName}`;
  /** Configuration for the `index.html` file */
  html?: {
    /** Additional entries to be included in the `<head>` tag */
    head?: string[];
    /** Additional entries to be included at the end of the `<body>` tag */
    script?: string[];
  };
}
