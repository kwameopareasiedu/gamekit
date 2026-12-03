/** Supported package manager names */
export enum PackageManagerName {
  NPM = "npm",
  YARN = "yarn",
}

/** Represents a package manager config */
export interface PackageManager {
  /** Package manager name */
  name: PackageManagerName;
  /** Required base commands */
  commands: {
    /** Base `run` command */
    run: string;
    /** Base `version` command */
    version: string;
  };
  /** List of steps to display after project initialization */
  postInitSteps: string[];
}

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
  /** Configuration for development environment */
  development?: {
    /** The host name to run the Vite dev server on */
    host?: string;
    /** The port number to start the Vite dev server on */
    port?: number;
    /**
     * The absolute base URL path. Defaults to '/'
     * @see [Vite base option docs](https://vite.dev/config/shared-options#base)
     */
    base?: string;
  };
  /** Configuration for production environment */
  build?: {
    /**
     * The absolute base URL path. Defaults to '/'
     * @see [Vite base option docs](https://vite.dev/config/shared-options#base)
     */
    base?: string;
  };
}

/** Represents a node within a file tree */
export type FileNode = {
  /** The file node content */
  content: string;
  /** The extension of the node. `null` indicates the no content formatting by Prettier */
  extension?: string | null;
};

/** Represents a writable file tree, where the keys are relative file paths from some root */
export type FileTree = {
  [path: string]: FileNode;
};

/** Represents project info from the analysis stage */
export interface ProjectInfo {
  /** Content read from the `.env` file */
  env: string;
  /** Config object derived from the `gamekit.config.s` file */
  config: GameKitConfig;
  /** Latest modification time across all files in the project's `public` directory */
  publicDirMTimeMs: number;
  /** Version string from package.json */
  version: string;
}

/** Represents a project update operation */
export type ProjectUpdate =
  | { type: "create-runtime" }
  | { type: "update-config" }
  | { type: "update-env" }
  | { type: "update-public-dir" };
