import { FileTree, ProjectInfo, ProjectUpdate } from "@/types";
import { assertGameKitRootDir, getProjectPaths, writeFileTree } from "@/utils";
import fs from "fs-extra";
import { relative } from "node:path";

/**
 * Compares a current {@link ProjectInfo} to previous one, and modifies the project to match the
 * current {@link ProjectInfo}
 */
export async function update(
  rootDir: string,
  projectInfo: ProjectInfo,
  prevProjectInfo?: ProjectInfo,
) {
  assertGameKitRootDir(rootDir);

  const updates: ProjectUpdate[] = [];

  if (!prevProjectInfo) updates.push({ type: "create-runtime" });
  if (projectInfo.env !== prevProjectInfo?.env) updates.push({ type: "update-env" });
  if (projectInfo.html !== prevProjectInfo?.html) updates.push({ type: "update-html" });
  if (JSON.stringify(projectInfo.config) !== JSON.stringify(prevProjectInfo?.config))
    updates.push({ type: "update-config" });
  if (projectInfo.publicDirMTimeMs !== prevProjectInfo?.publicDirMTimeMs)
    updates.push({ type: "update-public-dir" });

  for (const update of updates) {
    switch (update.type) {
      case "create-runtime":
        await createRuntime(rootDir);
        break;
      case "update-config":
        updateConfig(rootDir);
        break;
      case "update-env":
        await updateEnv(rootDir);
        break;
      case "update-html":
        updateHtml(rootDir);
        break;
      case "update-public-dir":
        updatePublicDir(rootDir);
        break;
    }
  }

  return updates;
}

async function createRuntime(rootDir: string) {
  const fileTree: FileTree = {
    "package.json": {
      content: `
      {
        "name": "runtime",
        "private": true,
        "version": "0.0.0",
        "type": "module",
        "scripts": {
          "dev": "../../node_modules/.bin/vite",
          "build": "../../node_modules/.bin/tsc && ../../node_modules/.bin/vite build",
          "preview": "../../node_modules/.bin/vite preview"
        },
        "devDependencies": {
          "typescript": "~6.0.2",
          "vite": "^8.2.0"
        }
      }`,
    },

    "tsconfig.json": {
      content: `
      {
        "compilerOptions": {
          "target": "es2023",
          "module": "esnext",
          "lib": ["ES2023", "DOM"],
          "allowArbitraryExtensions": true,
          "skipLibCheck": true,
          "moduleResolution": "bundler",
          "allowImportingTsExtensions": true,
          "verbatimModuleSyntax": true,
          "moduleDetection": "force",
          "noEmit": true,
          "noUnusedLocals": true,
          "noUnusedParameters": true,
          "erasableSyntaxOnly": true,
          "noFallthroughCasesInSwitch": true,
          "jsx": "react-jsx",
          "jsxImportSource": "gamekit-engine/utils",
          "rootDir": "../../",
          "paths": {
            "@/*": ["../../src/*"]
          },
          "types": ["vite/client"]
        },
        "include": ["src", "../../src"]
      }`,
    },

    "vite.config.ts": {
      content: `
      import { defineConfig } from "vite";
      import { resolve } from "node:path";
      import tailwindcss from "@tailwindcss/vite";

      const __dirname = import.meta.dirname;
      const srcRoot = resolve(__dirname, "../../src");
      const assetsRoot = resolve(__dirname, "../../src/assets");

      export default defineConfig({
        plugins: [
          tailwindcss(),
          {
            name: "watch-gamekit-assets",
            configureServer(server) {
              server.watcher.add(assetsRoot);
            },
          },
        ],
        build: {
          outDir: "dist/web",
        },
        resolve: {
          alias: {
            "@": srcRoot,
          },
        },
        server: {
          fs: {
            allow: [__dirname, srcRoot],
          },
        },
        oxc: {
          jsxInject: 'import { jsx } from "gamekit-engine/utils/jsx-runtime"',
        }
      });`,
    },

    "index.html": {
      content: `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <link rel="stylesheet" href="_start.css" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>GameKit Project</title>
        </head>

        <body>
          <script type="module" src="_start.ts"></script>
        </body>
      </html>`,
    },

    "_start.ts": {
      content: `
      import { __internal__registerAssetUrls } from "gamekit-engine/core/assets";

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      type ModuleNamespace = Record<string, any> & { [Symbol.toStringTag]: "Module" };

      if (import.meta.hot) {
        import.meta.hot.accept(
          "../../src/main",
          (mod: ModuleNamespace | undefined) => {
            if (mod && "default" in mod) {
              mod.default();
            }
          }
        );
      }
      
      await __internal__registerAssetUrls(
        import.meta.glob("@/assets/**/*.*", {
          import: "default",
          query: "?url",
          eager: true,
        }),
      );
      
      const { default: launch } = await import("@/main"); 

      if (typeof launch !== "function") {
        throw "main.ts: no default function export";
      }
      
      const launchButton = document.querySelector("#__launch-btn")!;

      launchButton.addEventListener("click", async () => {
        const launchDiv = document.querySelector("#__launcher")!;
        (launchDiv as HTMLDivElement).hidden = true;

        await launch();
      });`,
    },

    "_start.css": {
      content: `
      @import "tailwindcss";
      @import "../../src/main.css";
      
      @source "../../src";
      
      html {
        background-color: black;
      }`,
    },
  };

  const { runtimeDir } = getProjectPaths(rootDir);
  fs.removeSync(runtimeDir);

  await writeFileTree(runtimeDir, fileTree);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function updateConfig(_: string) {}

async function updateEnv(rootDir: string) {
  const { envFile, runtimeEnvFile, workspaceEnvTypesFile } = getProjectPaths(rootDir);
  fs.copyFileSync(envFile, runtimeEnvFile);

  const envLines = fs
    .readFileSync(envFile, { encoding: "utf-8" })
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce((lines, line) => {
      const [key, value] = line.split("=").map((part) => part.trim());
      return `${lines}\n${key}: "${value}"`;
    }, "");

  await writeFileTree(rootDir, {
    [`${relative(rootDir, workspaceEnvTypesFile)}`]: {
      content: `
      interface ViteTypeOptions {
        strictImportMetaEnv: unknown;
      }
    
      interface ImportMetaEnv {
      ${envLines}
      }
      
      interface ImportMeta {
        readonly env: ImportMetaEnv;
      }`,
    },
  });
}

function updateHtml(rootDir: string) {
  const { htmlFile, runtimeHtmlFile } = getProjectPaths(rootDir);
  fs.copyFileSync(htmlFile, runtimeHtmlFile);
}

function updatePublicDir(rootDir: string) {
  const { publicDir, runtimePublicDir } = getProjectPaths(rootDir);
  fs.copySync(publicDir, runtimePublicDir);
}
