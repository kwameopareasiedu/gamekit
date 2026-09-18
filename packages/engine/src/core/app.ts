import {
  disposeScene,
  flushScene,
  renderScene,
  Scene,
  setCurrentScene,
  startScene,
  updateScene,
} from "@/core/scene";
import { debug, error, FRAME_INTERVAL_MS, MAX_FRAME_TIME_MS } from "@/utils/helpers";
import { freezeInputState, initInput, resetInputState } from "@/core/input";
import { disposeRenderer, initRenderer, setResolution, updateView } from "@/core/renderer";
import { Resolution, resolutions } from "@/core/settings";
import { cameraUpdated, resetCameraUpdated } from "@/core/camera";

let appIsRunning = false;
let resolution: Resolution = resolutions.hd;
let currentScene: Scene | null = null;
let stagedScene: Scene | null = null;
let hmrAvailable = false;

/** Initializes GameKit and starts the fixed-step game loop */
export async function init(args: { initialScene: Scene; resolution?: Resolution }) {
  if (appIsRunning) {
    debug("updating application");
    resolution = args.resolution ?? resolutions.hd;

    setResolution(resolution);

    hmrAvailable = true;
    return;
  }

  debug("creating application");
  resolution = args.resolution ?? resolutions.hd;

  initRenderer({ resolution });
  initInput();

  debug("created application");

  currentScene = args.initialScene;
  appIsRunning = true;

  debug("starting application");

  await beginGameLoop();
}

/** Stages a scene to be loaded in after the current frame */
export function loadScene(scene: Scene) {
  if (!scene) throw new Error("cannot load a null scene");
  stagedScene = scene;
}

/** Notifies the application to quit */
export function quit() {
  appIsRunning = false;
}

/** Returns the current resolution */
export function getResolution() {
  return resolution;
}

/** @internal Processes a frame in the game loop */
async function beginGameLoop() {
  try {
    const nextFrame = () => {
      return new Promise((resolve) => requestAnimationFrame(resolve));
    };

    let lastFrameTime = 0;
    let frameTimeAcc = 0;

    if (currentScene) {
      toggleLoader(true);

      await startScene(currentScene);
      setCurrentScene(currentScene);

      toggleLoader(false);
    }

    while (appIsRunning) {
      const currentFrameTime = performance.now();
      const elapsedTime = Math.min(currentFrameTime - lastFrameTime, MAX_FRAME_TIME_MS);
      lastFrameTime = currentFrameTime;
      frameTimeAcc += elapsedTime;

      while (frameTimeAcc >= FRAME_INTERVAL_MS && appIsRunning) {
        frameTimeAcc -= FRAME_INTERVAL_MS;

        freezeInputState();

        if (currentScene) {
          await updateScene(currentScene);
        }

        resetInputState();
      }

      if (currentScene) {
        if (cameraUpdated()) {
          updateView();
          resetCameraUpdated();
        }

        await renderScene(currentScene);
        await flushScene(currentScene, hmrAvailable);
      }

      if (stagedScene) {
        toggleLoader(true);

        if (currentScene) {
          await disposeScene(currentScene);
        }

        currentScene = stagedScene;

        await startScene(currentScene);
        setCurrentScene(currentScene);

        stagedScene = null;

        toggleLoader(false);
      }

      hmrAvailable = false;

      await nextFrame();
    }
  } catch (err) {
    error("uncaught exception", err);
    throw err;
  } finally {
    debug("disposing application");

    if (currentScene) {
      await disposeScene(currentScene);
    }

    disposeRenderer();

    appIsRunning = false;

    debug("application disposed");
  }
}

/** @internal Toggles the visibility of the loading div */
function toggleLoader(visible: boolean) {
  const loader = document.getElementById("__loader")!;
  loader.hidden = !visible;
}
