import { info, warn } from "@/utils";
import { Scene } from "@/core/scene";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ModuleNamespace = Record<string, any> & { [Symbol.toStringTag]: "Module" };

const FRAME_INTERVAL_MS = (1000 / 240) | 0;

let appIsRunning = false;
let lastFrameTime: number = 0;
let frameTimeAccumulator: number = 0;
let currentScene: Scene | null = null;
let nextScene: Scene | null = null;

/** Initializes GameKit and starts the fixed-step game loop */
export function init(args?: { initialScene?: Scene }) {
  if (appIsRunning) {
    warn("already initialized, skipping...");
    return;
  }

  nextScene = args?.initialScene ?? null;
  appIsRunning = true;

  info("created application");
  currentScene?._start();

  requestAnimationFrame(processFrame);
  info("application started");
}

/** Stages a scene to be loaded in after the current frame */
export function loadScene(scene: Scene) {
  nextScene = scene;
}

/**
 * Sets the running flag of the application to `false`,
 * triggering shutdown at the end of the current frame.
 */
export function quit() {
  appIsRunning = false;
}

/** Engine-level handler for Vite HMR to be called in import.meta.hot.accept */
export function handleHmr(modules: Array<ModuleNamespace | undefined>) {}

/** Processes a frame in the game loop */
function processFrame() {
  try {
    const currentFrameTime = performance.now();
    const timeDiff = currentFrameTime - lastFrameTime;
    lastFrameTime = currentFrameTime;
    frameTimeAccumulator += timeDiff;

    while (frameTimeAccumulator >= FRAME_INTERVAL_MS && appIsRunning) {
      frameTimeAccumulator -= FRAME_INTERVAL_MS;
      currentScene?._update();
    }

    currentScene?._render();
    currentScene?._disposeFrame();

    if (nextScene) {
      currentScene?._stop();
      currentScene?._dispose();

      currentScene = nextScene;
      currentScene._start();

      nextScene = null;
    }
  } catch (err) {
    console.error(err);
  } finally {
    if (appIsRunning) {
      requestAnimationFrame(processFrame);
    } else {
      info("disposing application");
      currentScene?._dispose();
      info("application disposed");
    }
  }
}
