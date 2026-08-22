import { Scene } from "@/core/scene";
import { FRAME_INTERVAL_MS, info, MAX_FRAME_TIME_MS, warn } from "@/utils/helpers";
import { Timeout } from "@/utils/timeout";
import { __freezeInputState, __resetInputState } from "@/core/input";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ModuleNamespace = Record<string, any> & { [Symbol.toStringTag]: "Module" };

let appIsRunning = false;
let lastFrameTime: number = 0;
let frameTimeAcc: number = 0;
let currentScene: Scene | null = null;
let stagedScene: Scene | null = null;
let newTimeouts: Timeout[] = [];
let timeouts: Timeout[] = [];

/** Initializes GameKit and starts the fixed-step game loop */
export function init(args?: { initialScene?: Scene }) {
  if (appIsRunning) {
    warn("already initialized, skipping...");
    return;
  }

  stagedScene = args?.initialScene ?? null;
  appIsRunning = true;

  info("created application");
  currentScene?.__start();

  requestAnimationFrame(processFrame);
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
    newTimeouts.push(new Timeout(0, taskOrTimeoutMs));
  } else {
    if (!task) throw "cannot schedule an undefined task";
    newTimeouts.push(new Timeout(taskOrTimeoutMs, task));
  }
}

/** Engine-level handler for Vite HMR to be called in import.meta.hot.accept */
export function handleHmr(modules: Array<ModuleNamespace | undefined>) {}

/** Processes a frame in the game loop */
function processFrame() {
  try {
    const currentFrameTime = performance.now();
    const elapsedTime = Math.min(currentFrameTime - lastFrameTime, MAX_FRAME_TIME_MS);
    lastFrameTime = currentFrameTime;
    frameTimeAcc += elapsedTime;

    while (frameTimeAcc >= FRAME_INTERVAL_MS && appIsRunning) {
      frameTimeAcc -= FRAME_INTERVAL_MS;

      __freezeInputState();

      for (const timeout of timeouts) {
        timeout.__update();
      }

      currentScene?.__update();

      timeouts = timeouts.filter((timeout) => {
        return !timeout.completed;
      });

      __resetInputState();
    }

    // To prevent concurrent modification bugs, we add new timeouts generated during this
    // frame after the update phase is completed
    timeouts = [...timeouts, ...newTimeouts];
    newTimeouts = [];

    currentScene?.__render();
    currentScene?.__flush();

    if (stagedScene) {
      currentScene?.__dispose();

      currentScene = stagedScene;
      currentScene.__start();

      stagedScene = null;
    }
  } catch (err) {
    console.error(err);
  } finally {
    if (appIsRunning) {
      requestAnimationFrame(processFrame);
    } else {
      info("disposing application");
      //      currentScene?._dispose();
      info("application disposed");
    }
  }
}
