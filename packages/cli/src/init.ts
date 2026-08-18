import fs from "fs-extra";
import { relative } from "node:path";
import { execSync } from "node:child_process";
import { packageManagers, writeFileTree } from "@/utils";
import { FileTree, PackageManagerName } from "@/types";

/** Initializes a new GameKit project */
export async function init(
  rootDir: string,
  opts: {
    projectName: string;
    projectDescription: string;
    projectVersion: string;
    projectAuthor: string;
    packageManagerName: PackageManagerName;
  },
) {
  if (!fs.existsSync(rootDir)) {
    fs.ensureDirSync(rootDir);
  } else if (fs.readdirSync(rootDir).length !== 0) {
    throw `./${relative(process.cwd(), rootDir)}: directory is not empty`;
  }

  const packageManager = packageManagers[opts.packageManagerName];
  if (!packageManager) throw `unsupported package manager: ${opts.packageManagerName}`;

  const packageManagerVersion = execSync(packageManager.commands.version, {
    encoding: "utf-8",
  }).trim();

  if (!packageManagerVersion) throw `package manager not found: ${opts.packageManagerName}`;

  const projectFileTree = generateNewProjectFileTree({
    projectName: opts.projectName,
    projectDescription: opts.projectDescription,
    projectVersion: opts.projectVersion,
    projectAuthor: opts.projectAuthor,
    packageManagerName: opts.packageManagerName,
    packageManagerVersion: packageManagerVersion,
  });

  await writeFileTree(rootDir, projectFileTree);
}

function generateNewProjectFileTree(args: {
  projectName: string;
  projectDescription: string;
  projectVersion: string;
  projectAuthor: string;
  packageManagerName: string;
  packageManagerVersion: string;
}): FileTree {
  return {
    ".env": {
      content: "",
    },

    "package.json": {
      content: `
      {
        "name": "${args.projectName}",
        "description": "${args.projectDescription}",
        "version": "${args.projectVersion}",
        "author": "${args.projectAuthor}",
        "private": true,
        "type": "module",
        "scripts": {
          "dev": "gamekit run",
          "build": "gamekit build"
        },
        "dependencies": {},
        "devDependencies": {
          "@eslint/js": "^10.0.1",
          "@rollup/plugin-commonjs": "^29.0.3",
          "@rollup/plugin-node-resolve": "^16.0.3",
          "@rollup/plugin-typescript": "^12.3.0",
          "@tailwindcss/vite": "^4.3.0",
          "@types/node": "^24.13.2",
          "eslint": "^10.7.0",
          
          "fs-extra": "^11.3.6",
          "globals": "^17.7.0",
          "kill-port": "^2.0.1",
          "prettier": "3.9.4",
          "rollup": "^4.62.2",
          "rollup-plugin-dts": "^6.4.1",
          "rollup-plugin-typescript-paths": "^1.5.0",
          "tailwindcss": "^4.3.0",
          "tslib": "^2.8.1",
          "turbo": "^2.10.4",
          "typescript": "~6.0.2",
          "typescript-eslint": "^8.62.0",
          "vite": "^8.1.1"
        }
      }`,
    },

    ".gitignore": {
      content: [
        "gamekit",
        ".idea",
        ".vscode",
        "node_modules",
        "dist",
        "temp",
        ".env",
        ".env*",
        "!.env.sample",
      ].join("\n"),
    },

    "tsconfig.json": {
      content: `
      {
        "compilerOptions": {
          "target": "ESNext",
          "module": "ESNext",
          "moduleResolution": "Bundler",
          "esModuleInterop": true,
          "forceConsistentCasingInFileNames": true,
          "allowImportingTsExtensions": true,
          "strict": true,
          "noEmit": true,
          "skipLibCheck": true,
          "rootDir": ".",
          "paths": {
            "@/*": ["./src/*"]
          },
          "types": ["vite/client", "./gamekit/env"]
        },
        "include": ["./src", "./gamekit"]
      }`,
    },

    "eslint.config.js": {
      content: `
      import js from "@eslint/js";
      import globals from "globals";
      import tseslint from "typescript-eslint";
      import { defineConfig } from "eslint/config";
      
      export default defineConfig([
        {
          files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
          plugins: { js },
          extends: ["js/recommended"],
          languageOptions: { globals: { ...globals.browser, ...globals.node } },
        },
        tseslint.configs.recommended,
      ]);`,
    },

    ".prettierrc": {
      content: `
      {
        "tabWidth": 2,
        "useTabs": false,
        "printWidth": 100,
        "singleQuote": false,
        "jsxSingleQuote": false,
        "trailingComma": "all",
        "semi": true,
        "bracketSameLine": true,
        "arrowParens": "always"
      }`,
      extension: "json",
    },

    "gamekit.config.ts": {
      content: `
      import {defineConfig} from "gamekit-engine";
      
      export default defineConfig({
        packageManager: {
          name: "${args.packageManagerName}",
          version: "${args.packageManagerVersion}",
        },
      });`,
    },

    "gamekit/env.d.ts": {
      content: `
      interface ViteTypeOptions {
        strictImportMetaEnv: unknown;
      }

      interface ImportMetaEnv {
      }
      
      interface ImportMeta {
        readonly env: ImportMetaEnv;
      }`,
    },

    "src/index.html": {
      content: `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${args.projectName}</title>
        </head>
        <body>
          <div id="root"></div>
          <script type="module" src="/src/index.ts"></script>
        </body>
      </html>`,
    },

    "src/index.ts": {
      content: `
      import { launchApplication } from "gamekit-engine";
      import { App } from "@/app";
      
      launchApplication(
        new App(),
        document.getElementById("root")!
      );`,
    },

    "src/app.ts": {
      content: `
      import { Application } from "gamekit-engine";
      
      export class App extends Application {
        constructor() {
          super("${args.projectName}");
        }
    
        run() {
          // Load a new scene here
        }
      }`,
    },
  };
}
