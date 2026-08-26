import fs from "fs-extra";
import { relative } from "node:path";
import { execSync } from "node:child_process";
import { PackageManagerName } from "shared/package-manager";
import { packageManagers, writeFileTree } from "@/utils";
import { FileTree } from "@/types";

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
          "gamekit-engine": "^0.1.0",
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
      import {defineConfig} from "gamekit-engine/utils/helpers";
      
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
          <link rel="stylesheet" href="_start.css" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${args.projectName}</title>
        </head>

        <body>
          <canvas id="__canvas" class="fixed top-0 left-0 w-screen h-screen z-10"></canvas>
          <div id="__ui" class="fixed top-0 left-0 w-screen h-screen z-20"></div>
          <div id="__loader" class="fixed top-0 left-0 w-screen h-screen z-30 flex flex-col items-center justify-center gap-2 bg-black">
            <div class="size-16">
              <img src="/favicon.svg" class="size-full object-contain" alt="Gamekit">
            </div>
    
            <div class="size-8">
              <img src="/loader.svg" class="size-full object-contain" alt="Loader">
            </div>
          </div>

          <script type="module" src="_start.ts"></script>
        </body>
      </html>`,
    },

    "src/assets/manifest.ts": {
      content: `
      export default import.meta.glob("@/assets/**/*.*", { 
        import: "default",
        query: "?url",
        eager: true
      });`
    },

    "src/main.ts": {
      content: `
      import { init } from "gamekit-engine/core/app";
      import { createScene } from "gamekit-engine/core/scene";
      import { createSystem } from "gamekit-engine/core/system";
      import { KEY_SPACE, keyDown, keyHeld, keyReleased } from "gamekit-engine/core/input";
      import { info } from "gamekit-engine/utils/helpers";
      
      export default function() {
        init({
          initialScene: createScene({
            id: "first-scene",
            entities: [],
            systems: [
              createSystem({
                id: "first-system",
                update: () => {
                  // Detects if the spacebar has been pressed, held and released
                  if (keyDown(KEY_SPACE)) info("Spacebar down");
                  if (keyHeld(KEY_SPACE)) info("Spacebar held");
                  if (keyReleased(KEY_SPACE)) info("Spacebar released");
                }
              })
            ]
          })
        });
      }`,
    },

    "src/main.css": {
      content: "",
    },

    "src/public/favicon.svg": {
      content: `
      <?xml version="1.0" encoding="UTF-8"?>
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="531" height="531">
      <path d="M0 0 C1.37309326 0.25740967 1.37309326 0.25740967 2.77392578 0.52001953 C25.12210734 4.75071064 46.38825801 11.38565275 67 21 C67.84159668 21.39058594 68.68319336 21.78117187 69.55029297 22.18359375 C87.29283591 30.5073401 103.82748168 40.57725685 119 53 C119.52754883 53.43135254 120.05509766 53.86270508 120.59863281 54.30712891 C138.32746192 68.87199481 154.26041263 84.58543362 168 103 C168.49000488 103.65484375 168.98000977 104.3096875 169.48486328 104.984375 C199.9400515 146.02203138 219.94021454 198.59239597 220.203125 250.01171875 C220.21013931 250.93450119 220.21715363 251.85728363 220.22438049 252.80802917 C220.24178136 255.76790304 220.24823233 258.72757687 220.25 261.6875 C220.25101212 263.20407196 220.25101212 263.20407196 220.25204468 264.75128174 C220.23651746 279.37502207 219.86625143 293.61607478 217 308 C216.82307617 308.93279785 216.64615234 309.8655957 216.46386719 310.82666016 C209.3335643 347.93748527 195.33781293 384.29291928 173 415 C172.30656494 415.97090576 172.30656494 415.97090576 171.59912109 416.96142578 C165.4535039 425.54477026 158.94145362 433.54453293 151.66015625 441.1875 C149.5601847 443.40773424 147.57649976 445.65233112 145.625 448 C104.65967729 495.1150806 38.11361386 523.1638525 -23 528 C-26.33771621 528.1452584 -29.67110657 528.18604423 -33.01171875 528.203125 C-33.93450119 528.21013931 -34.85728363 528.21715363 -35.80802917 528.22438049 C-38.76790304 528.24178136 -41.72757687 528.24823233 -44.6875 528.25 C-45.69854797 528.25067474 -46.70959595 528.25134949 -47.75128174 528.25204468 C-62.37502207 528.23651746 -76.61607478 527.86625143 -91 525 C-91.93279785 524.82307617 -92.8655957 524.64615234 -93.82666016 524.46386719 C-135.82127054 516.39521631 -176.83802393 499.40226443 -210 472 C-210.52464844 471.57009766 -211.04929687 471.14019531 -211.58984375 470.69726562 C-229.32314958 456.13214033 -245.2582036 440.41752706 -259 422 C-259.49000488 421.34515625 -259.98000977 420.6903125 -260.48486328 420.015625 C-268.29301062 409.49432843 -274.92806921 398.60163136 -281 387 C-281.35545898 386.33145996 -281.71091797 385.66291992 -282.07714844 384.97412109 C-293.93695687 362.59638867 -301.77058985 338.85363496 -306.8125 314.0625 C-307.00739014 313.10577393 -307.20228027 312.14904785 -307.40307617 311.16333008 C-310.50157685 295.06450923 -311.37645762 279.29919432 -311.3125 262.9375 C-311.31034485 261.94454926 -311.3081897 260.95159851 -311.30596924 259.92855835 C-311.25438283 245.10939394 -310.8751493 230.58240594 -308 216 C-307.80132324 214.97567871 -307.60264648 213.95135742 -307.39794922 212.89599609 C-300.08256645 176.31908224 -285.97993304 140.33888514 -264 110 C-263.23945313 108.94683594 -262.47890625 107.89367187 -261.6953125 106.80859375 C-259.5032934 103.83912843 -257.26901475 100.91096021 -255 98 C-254.31679687 97.12214844 -253.63359375 96.24429688 -252.9296875 95.33984375 C-212.41438618 44.58358988 -155.39447658 12.50446163 -92 0 C-90.69216553 -0.26901123 -90.69216553 -0.26901123 -89.35791016 -0.54345703 C-61.32150732 -6.06952038 -27.97669066 -5.59097445 0 0 Z " fill="#19007F" transform="translate(311,3)"/>
      <path d="M0 0 C2 0 2 0 3.375 1.36328125 C3.91125 2.00652344 4.4475 2.64976563 5 3.3125 C7.78139186 6.60324139 10.6592566 9.74985996 13.625 12.875 C41.66596352 43.76686573 59.4465 84.27550969 67 125 C67.16371094 125.87849609 67.32742188 126.75699219 67.49609375 127.66210938 C73.85896216 163.55184237 70.46466999 201.30430272 60 236 C59.60603027 237.32837891 59.60603027 237.32837891 59.20410156 238.68359375 C49.35822195 271.17372929 31.63389728 300.66331419 8.48828125 325.32421875 C6.40338915 327.56621418 4.40889794 329.8467535 2.4375 332.1875 C-33.66325984 373.55472363 -93.69955385 397.9358456 -147.390625 401.6484375 C-208.29436133 405.21916167 -270.03192577 388.40327504 -316.5625 347.63085938 C-318.94931728 345.50281693 -321.30362971 343.34244945 -323.64453125 341.1640625 C-325.60915091 339.35908855 -327.60286019 337.66188068 -329.6875 336 C-330.450625 335.34 -331.21375 334.68 -332 334 C-332 333.34 -332 332.68 -332 332 C-330.71468252 330.73365575 -330.71468252 330.73365575 -328.82610226 329.19316578 C-322.47360653 323.78309929 -316.67249463 317.81055475 -310.78236389 311.90934753 C-309.44407275 310.57220967 -308.10556388 309.2352897 -306.76685709 307.89856797 C-303.10190533 304.23778085 -299.44006693 300.57389344 -295.77874839 296.90947306 C-291.8249366 292.95339585 -287.86824495 289.00020074 -283.91192627 285.04663086 C-276.16881015 277.30795843 -268.42839632 269.56658856 -260.6889521 261.82424404 C-254.40189523 255.53492863 -248.11386279 249.24659014 -241.82513237 242.95894814 C-240.93006333 242.06403233 -240.03499429 241.16911652 -239.11280195 240.24708206 C-237.29455119 238.42915102 -235.47629819 236.61122223 -233.65804296 234.79329566 C-217.10143563 218.23945752 -200.54764973 201.68280107 -183.99504791 185.12495802 C-168.87797473 170.00313458 -153.75831171 154.88390519 -138.63647461 139.7668457 C-121.64449553 122.78021716 -104.65413719 105.79197051 -87.66637033 88.80112916 C-85.85696808 86.99140835 -84.04756374 85.18168964 -82.23815727 83.37197304 C-81.34785027 82.48151176 -80.45754327 81.59105048 -79.54025726 80.67360553 C-73.25425852 74.38674191 -66.96709715 68.1010424 -60.67949104 61.81578636 C-53.02589848 54.16499157 -45.37407623 46.51243158 -37.72455323 38.85756781 C-33.81889306 34.94927102 -29.9124219 31.0417938 -26.00379753 27.13646126 C-22.43121736 23.56684457 -18.86092433 19.99495733 -15.29250007 16.42118625 C-13.99616184 15.12372412 -12.69896582 13.8271184 -11.40086139 12.53142335 C-9.64664378 10.78021408 -7.89548606 9.02600292 -6.14511204 7.27095318 C-5.63182225 6.76000456 -5.11853247 6.24905594 -4.58968845 5.72262403 C-1.96514863 3.10965223 -1.96514863 3.10965223 0 0 Z " fill="#FEFEFE" transform="translate(431,99)"/>
      <path d="M0 0 C7.34441102 6.96499495 14.50538756 17.35083267 16.25 27.4375 C16.25 29.0875 16.25 30.7375 16.25 32.4375 C6.35 32.4375 -3.55 32.4375 -13.75 32.4375 C-15.4 29.1375 -17.05 25.8375 -18.75 22.4375 C-24.19134108 16.67608003 -30.5043397 13.03700403 -38.484375 12.125 C-48.91658033 11.88924395 -57.69051974 13.50944677 -65.75 20.4375 C-76.40360701 31.06689427 -78.0292531 46.14410112 -78.0690918 60.42553711 C-77.88863289 71.82704714 -74.78462363 83.79412048 -66.96875 92.3984375 C-64.98725571 94.2619857 -62.96892321 95.86593237 -60.75 97.4375 C-59.83541016 98.09105469 -59.83541016 98.09105469 -58.90234375 98.7578125 C-50.75029244 103.39297487 -38.72498865 102.77494779 -29.80078125 100.77734375 C-27.54113421 99.86638657 -25.73525939 98.84477248 -23.75 97.4375 C-23.03585938 96.963125 -22.32171875 96.48875 -21.5859375 96 C-14.2554449 90.45548196 -12.49013137 83.13815686 -10.75 74.4375 C-20.65 74.4375 -30.55 74.4375 -40.75 74.4375 C-40.75 67.1775 -40.75 59.9175 -40.75 52.4375 C-21.61 52.4375 -2.47 52.4375 17.25 52.4375 C17.25 96.94774011 17.25 96.94774011 2.42578125 112.4140625 C-13.77946425 127.48464988 -32.36859926 129.20912168 -53.61328125 128.61669922 C-59.47609996 128.28175923 -64.4243571 126.97013907 -69.75 124.4375 C-70.69230469 124.01339844 -71.63460937 123.58929688 -72.60546875 123.15234375 C-79.6544004 119.66190725 -85.20248673 114.96541075 -90.75 109.4375 C-91.31460938 108.89609375 -91.87921875 108.3546875 -92.4609375 107.796875 C-107.38355953 92.16365192 -109.26977383 69.31811331 -108.84326172 48.94775391 C-108.66949265 44.27054565 -107.98064513 39.94279281 -106.75 35.4375 C-106.50507813 34.42042969 -106.26015625 33.40335938 -106.0078125 32.35546875 C-101.45537638 15.37447917 -91.21433385 2.94365283 -76.75 -6.5625 C-73.16556953 -8.48256457 -69.53986031 -10.09485802 -65.75 -11.5625 C-64.71875 -11.975 -63.6875 -12.3875 -62.625 -12.8125 C-40.98771927 -18.45700802 -17.43466495 -14.08648535 0 0 Z " fill="#FCFCFD" transform="translate(236.75,138.5625)"/>
      <path d="M0 0 C9.57 0 19.14 0 29 0 C29 20.13 29 40.26 29 61 C33.006051 59.66464967 34.55672027 57.00655761 37 53.75 C40.72170906 48.89538084 44.5123169 44.13879194 48.5 39.5 C52.26460903 35.10717644 55.89210811 30.63393861 59.4375 26.0625 C64.61313722 19.3931535 70.06485005 12.98663511 75.61889648 6.63061523 C77.14925124 4.90316395 77.14925124 4.90316395 78.66137695 2.33935547 C81 0 81 0 84.66699219 -0.56762695 C86.12719246 -0.56683964 87.58754992 -0.53883581 89.046875 -0.48828125 C89.81807678 -0.48120651 90.58927856 -0.47413177 91.3838501 -0.46684265 C93.84023212 -0.43891578 96.29431051 -0.37618739 98.75 -0.3125 C100.41793576 -0.28741461 102.08590736 -0.26460185 103.75390625 -0.24414062 C107.83682127 -0.18909562 111.91802049 -0.10284057 116 0 C109.9498465 8.13912333 103.58568116 15.97793953 97.00512695 23.6940918 C92.28755226 29.22616373 87.72719685 34.84464495 83.29248047 40.60620117 C80.75896593 43.86545734 78.14035274 47.00514658 75.3828125 50.078125 C74.77872559 50.75375488 74.17463867 51.42938477 73.55224609 52.12548828 C72.37098013 53.43605022 71.17889285 54.73695663 69.97509766 56.02685547 C68.15741727 57.98750537 68.15741727 57.98750537 66 61 C66.32242383 64.08174527 67.58985569 66.16263953 69.34375 68.66796875 C69.83907227 69.38291504 70.33439453 70.09786133 70.84472656 70.83447266 C71.3909668 71.61097168 71.93720703 72.3874707 72.5 73.1875 C73.69328338 74.9071532 74.88596137 76.62722659 76.078125 78.34765625 C76.71556641 79.26434082 77.35300781 80.18102539 78.00976562 81.12548828 C81.45602953 86.10295531 84.85051573 91.11552249 88.25 96.125 C89.68480441 98.23573923 91.11970151 100.34641546 92.5546875 102.45703125 C95.2261164 106.38808583 97.89614129 110.32008576 100.5645752 114.25317383 C102.12518596 116.55313891 103.68651402 118.85261657 105.2479248 121.15203857 C106.35122118 122.77746791 107.45345442 124.40361871 108.55566406 126.02978516 C109.2256543 127.01640137 109.89564453 128.00301758 110.5859375 129.01953125 C111.1742334 129.88682861 111.7625293 130.75412598 112.36865234 131.64770508 C113.43962571 133.19197751 114.55415458 134.70710377 115.71337891 136.1862793 C117 138 117 138 117 140 C105.97814594 142.73224675 92.60023175 145.34843767 82 140 C70.34819565 130.54169497 63.02259802 115.11623624 55.89746094 102.18652344 C52.25131079 95.57759194 48.1833631 89.27976019 44 83 C43.27288818 83.73178467 42.54577637 84.46356934 41.79663086 85.2175293 C40.09741604 86.9081405 38.36581882 88.56801799 36.58032227 90.16723633 C29.23997701 97.58923513 28.85954639 104.11678917 28.85351562 114.18554688 C28.88053677 116.01954585 28.90854344 117.85353056 28.9375 119.6875 C28.93442009 121.56446426 28.92729193 123.44142646 28.91601562 125.31835938 C28.88982231 129.88204155 28.94668172 134.43382224 29 139 C19.43 139 9.86 139 0 139 C0 93.13 0 47.26 0 0 Z " fill="#1A017F" transform="translate(278,276)"/>
      </svg>`,
      extension: "html",
    },

    "src/public/loader.svg": {
      content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g fill="#FF156D" stroke="#FF156D" stroke-width="15"><circle r="15" cx="50" cy="150"><animateTransform attributeName="transform" type="translate" calcMode="spline" dur="0.5" values="0 0;0 -100" keySplines=".5 0 .5 1" repeatCount="indefinite"></animateTransform></circle><circle r="15" cx="50" cy="50"><animateTransform attributeName="transform" type="translate" calcMode="spline" dur="0.5" values="0 0;100 0" keySplines=".5 0 .5 1" repeatCount="indefinite"></animateTransform></circle><circle r="15" cx="150" cy="50"><animateTransform attributeName="transform" type="translate" calcMode="spline" dur="0.5" values="0 0;0 100 " keySplines=".5 0 .5 1" repeatCount="indefinite"></animateTransform></circle><circle r="15" cx="150" cy="150"><animateTransform attributeName="transform" type="translate" calcMode="spline" dur="0.5" values="0 0;-100 0" keySplines=".5 0 .5 1" repeatCount="indefinite"></animateTransform></circle></g></svg>`,
      extension: "html",
    },
  };
}
