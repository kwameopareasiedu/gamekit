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
  if (JSON.stringify(projectInfo.moduleGraph) !== JSON.stringify(prevProjectInfo?.moduleGraph))
    updates.push({ type: "update-hmr-config" });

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
      case "update-hmr-config":
        await updateHmrConfig(rootDir, projectInfo.moduleGraph);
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
          "rootDir": "../../",
          "paths": {
            "@/*": ["../../src/*"]
          }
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

      export default defineConfig({
        plugins: [tailwindcss()],
        resolve: {
          alias: {
            "@": resolve(__dirname, "../../src"),
          },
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
          <div id="__root"></div>
          <script type="module" src="_start.ts"></script>
        </body>
      </html>`,
    },

    "_start.ts": {
      content: `
      import { launch } from "./_hmr";

      const root = document.getElementById("__root")!;
      const canvas = document.createElement("canvas");
      const uiRoot = document.createElement("div");
      uiRoot.id = "__ui-root";
      
      root.appendChild(canvas);
      root.appendChild(uiRoot);
      
      function handleCanvasResize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      
      window.addEventListener("resize", handleCanvasResize);
      window.addEventListener("load", handleCanvasResize);
      
      if (typeof launch !== "function") {
        throw "main.ts: no default function export";
      }
      
      await launch();
      `,
    },

    "_hmr.ts": {
      content: `
      import { handleHmr } from "gamekit-engine/core/app";
      import launch from "@/main";
      
      if (import.meta.hot) {
        import.meta.hot.accept([], handleHmr);
      }
      
      export { launch };
      `,
    },

    "_start.css": {
      content: `
      @import "tailwindcss";
      @import "../../src/main.css";
      
      html {
        width: 100vw;
        height: 100vh;
        
        #__root{
          position: relative;
          
          #__ui-root {
            position: absolute;
            width: 100%;
            height: 100%;
            top: 0;
            left: 0;
            z-index: 10;
          }
        }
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

async function updateHmrConfig(rootDir: string, moduleGraph: string[]) {
  const fileTree: FileTree = {
    "_hmr.ts": {
      content: `
      import { handleHmr } from "gamekit-engine/core/app";
      import launch from "@/main";
      
      if (import.meta.hot) {
        import.meta.hot.accept(
          [${moduleGraph.map((path) => `"${path}"`).join(",")}],
          handleHmr
        );
      }
      
      export { launch };
      `,
    },
  };

  const { runtimeDir } = getProjectPaths(rootDir);
  await writeFileTree(runtimeDir, fileTree);
}
