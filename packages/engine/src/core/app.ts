import {
  __internal__disposeScene,
  __internal__flushScene,
  __internal__renderScene,
  __internal__startScene,
  __internal__updateScene,
  Scene,
} from "@/core/scene";
import { FRAME_INTERVAL_MS, info, MAX_FRAME_TIME_MS, warn } from "@/utils/helpers";
import { __internal__createTimeout, __internal__updateTimeout, Timeout } from "@/utils/timeout";
import { __internal__freezeInputState, __internal__resetInputState } from "@/core/input";

let appIsRunning = false;
let lastFrameTime = 0;
let frameTimeAcc = 0;
let currentScene: Scene | null = null;
let stagedScene: Scene | null = null;
let newTimeouts: Timeout[] = [];
let timeouts: Timeout[] = [];
let hmrAvailable = false;

/** Initializes GameKit and starts the fixed-step game loop */
export function init(args: { initialScene: Scene }) {
  if (appIsRunning) {
    warn("already initialized, skipping...");
    return;
  }

  info("created application");

  currentScene = args.initialScene;
  appIsRunning = true;

  __internal__startScene(currentScene);
  requestAnimationFrame(__internal__processFrame);

  info("application started");
}

/** Stages a scene to be loaded in after the current frame */
export function loadScene(scene: Scene) {
  stagedScene = scene;
}

/** Notifies the application to begin shutdown at the end of the current frame */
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
  if (typeof taskOrTimeoutMs === "function") {
    newTimeouts.push(__internal__createTimeout(0, taskOrTimeoutMs));
  } else {
    if (!task) throw "cannot schedule an undefined task";
    newTimeouts.push(__internal__createTimeout(taskOrTimeoutMs, task));
  }
}

/** Engine-level handler for Vite HMR to be called in import.meta.hot.accept */
export async function __internal__handleHmr() {
  info("HMR Detected");
  hmrAvailable = true;
}

/** Processes a frame in the game loop */
function __internal__processFrame() {
  try {
    const currentFrameTime = performance.now();
    const elapsedTime = Math.min(currentFrameTime - lastFrameTime, MAX_FRAME_TIME_MS);
    lastFrameTime = currentFrameTime;
    frameTimeAcc += elapsedTime;

    while (frameTimeAcc >= FRAME_INTERVAL_MS && appIsRunning) {
      frameTimeAcc -= FRAME_INTERVAL_MS;

      __internal__freezeInputState();

      for (const timeout of timeouts) {
        __internal__updateTimeout(timeout);
      }

      if (currentScene) {
        __internal__updateScene(currentScene);
      }

      timeouts = timeouts.filter((timeout) => {
        return !timeout.completed;
      });

      __internal__resetInputState();
    }

    // To prevent concurrent modification errors, we add new timeouts
    // generated during this frame here, after the update phase
    timeouts = [...timeouts, ...newTimeouts];
    newTimeouts = [];

    if (currentScene) {
      __internal__renderScene(currentScene);
      __internal__flushScene(currentScene, hmrAvailable);
    }

    if (stagedScene) {
      if (currentScene) {
        __internal__disposeScene(currentScene);
      }

      currentScene = stagedScene;

      __internal__startScene(currentScene);

      stagedScene = null;
    }

    hmrAvailable = false;
  } catch (err) {
    console.error(err);
  } finally {
    if (appIsRunning) {
      requestAnimationFrame(__internal__processFrame);
    } else {
      info("disposing application");
      //      currentScene?._dispose();
      info("application disposed");
    }
  }
}
