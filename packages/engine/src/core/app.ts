import {
  __internal__disposeScene,
  __internal__flushScene,
  __internal__renderScene,
  __internal__startScene,
  __internal__updateScene,
  Scene,
} from "@/core/scene";
import { error, FRAME_INTERVAL_MS, info, MAX_FRAME_TIME_MS, warn } from "@/utils/helpers";
import { __internal__createTimeout } from "@/utils/timeout";
import {
  __internal__freezeInputState,
  __internal__initInput,
  __internal__resetInputState,
} from "@/core/input";
import { __internal__initRenderer, __internal__updateRendererViewport } from "@/rendering/renderer";
import { Resolution, resolutions } from "@/core/settings";
import { Viewport } from "@/utils/types";

let appIsRunning = false;
let resolution: Resolution = resolutions.hd;
const viewport: Viewport = [0, 0, 0, 0];
let currentScene: Scene | null = null;
let stagedScene: Scene | null = null;
let hmrAvailable = false;

/** Initializes GameKit and starts the fixed-step game loop */
export async function init(args: { initialScene: Scene; resolution?: Resolution }) {
  if (appIsRunning) {
    warn("already initialized, skipping...");
    return;
  }

  resolution = args.resolution ?? resolutions.hd;

  __internal__initRoot({ resolution });
  __internal__initInput();
  __internal__initRenderer({ viewport });

  info("created application");

  currentScene = args.initialScene;
  appIsRunning = true;

  await __internal__beginGameLoop();

  info("application started");
}

/** Stages a scene to be loaded in after the current frame */
export function loadScene(scene: Scene) {
  if (!scene) throw "cannot load a null scene";
  stagedScene = scene;
}

/** Notifies the application to quit */
export function quit() {
  appIsRunning = false;
}

/** Schedules a task to be executed immediately after the end of the current frame */
export function scheduleTask(task: () => void): void;

/**
 * Schedules a task to be executed after a specified number of milliseconds has elapsed.
 * If `timeoutMs` is zero, `task` is executed immediately after the current frame
 */
export function scheduleTask(timeoutMs: number, task: () => void): void;

export function scheduleTask(taskOrTimeoutMs: number | (() => void), task?: () => void) {
  if (!currentScene) throw "no current scene";

  if (typeof taskOrTimeoutMs === "function") {
    currentScene.newTimeouts.push(__internal__createTimeout(0, taskOrTimeoutMs));
  } else {
    if (!task) throw "cannot schedule an undefined task";
    currentScene.newTimeouts.push(__internal__createTimeout(taskOrTimeoutMs, task));
  }
}

/** Engine-level HMR handler (Called in _start.ts) */
export async function __internal__handleHmr() {
  info("HMR Detected");
  hmrAvailable = true;
}

// Creates the canvas and UI root container
function __internal__initRoot(args: { resolution: Resolution }) {
  const canvas = document.getElementById("__canvas")! as HTMLCanvasElement;
  const resolutionAspect = args.resolution[0] / args.resolution[1];

  function handleCanvasResize() {
    canvas.width = Math.floor(window.innerWidth);
    canvas.height = Math.floor(window.innerHeight);

    if (window.innerWidth >= window.innerHeight) {
      viewport[3] = window.innerHeight;
      viewport[2] = viewport[3] * resolutionAspect;

      if (viewport[2] > window.innerWidth) {
        viewport[2] = window.innerWidth;
        viewport[3] = viewport[2] / resolutionAspect;
      }
    } else {
      viewport[2] = window.innerWidth;
      viewport[3] = viewport[2] / resolutionAspect;

      if (viewport[3] > window.innerHeight) {
        viewport[3] = window.innerHeight;
        viewport[2] = viewport[3] * resolutionAspect;
      }
    }

    viewport[0] = 0.5 * (window.innerWidth - viewport[2]);
    viewport[1] = 0.5 * (window.innerHeight - viewport[3]);

    __internal__updateRendererViewport(viewport);
  }

  window.addEventListener("resize", handleCanvasResize);
  handleCanvasResize();

  info("initialized html root");
}

/** Processes a frame in the game loop */
async function __internal__beginGameLoop() {
  try {
    const nextFrame = () => {
      return new Promise((resolve) => requestAnimationFrame(resolve));
    };

    let lastFrameTime = 0;
    let frameTimeAcc = 0;

    if (currentScene) {
      __internal__toggleLoader(true);

      await __internal__startScene(currentScene);

      __internal__toggleLoader(false);
    }

    while (appIsRunning) {
      const currentFrameTime = performance.now();
      const elapsedTime = Math.min(currentFrameTime - lastFrameTime, MAX_FRAME_TIME_MS);
      lastFrameTime = currentFrameTime;
      frameTimeAcc += elapsedTime;

      while (frameTimeAcc >= FRAME_INTERVAL_MS && appIsRunning) {
        frameTimeAcc -= FRAME_INTERVAL_MS;

        __internal__freezeInputState();

        if (currentScene) {
          await __internal__updateScene(currentScene);
        }

        __internal__resetInputState();
      }

      if (currentScene) {
        await __internal__renderScene(currentScene);
        await __internal__flushScene(currentScene, hmrAvailable);
      }

      if (stagedScene) {
        __internal__toggleLoader(true);

        if (currentScene) {
          await __internal__disposeScene(currentScene);
        }

        currentScene = stagedScene;

        await __internal__startScene(currentScene);

        stagedScene = null;

        __internal__toggleLoader(false);
      }

      hmrAvailable = false;

      await nextFrame();
    }
  } catch (err) {
    error("uncaught exception", err);
    throw err;
  } finally {
    info("disposing application");

    if (currentScene) {
      await __internal__disposeScene(currentScene);
    }

    info("application disposed");
  }
}

/** Toggles the visibility of the loading div */
function __internal__toggleLoader(visible: boolean) {
  const loader = document.getElementById("__loader")!;
  loader.hidden = !visible;
}
