import {
  disposeScene,
  flushScene,
  renderScene,
  Scene,
  setCurrentScene,
  startScene,
  updateScene,
} from "@/core/scene";
import { debug, error, setTimeDelta } from "@/utils/helpers";
import { disposeInput, freezeInputState, initInput, resetInputState } from "@/core/input";
import { disposeRenderer, initRenderer, setResolution, updateView } from "@/core/renderer";
import { Resolution, resolutions } from "@/core/settings";
import { getCamera } from "@/core/camera";
import { disposeAudio, initAudio } from "@/core/audio";

let appIsRunning = false;
let resolution: Resolution = resolutions.hd;
let currentScene: Scene | null = null;
let stagedScene: Scene | null = null;
let hmrAvailable = false;
let lastFrameTime = 0;
let cameraState = JSON.stringify(getCamera());

/** Initializes GameKit and starts the fixed-step game loop */
export async function init(args: { initialScene: Scene; resolution?: Resolution }) {
  if (appIsRunning) {
    debug("updating application");
    resolution = args.resolution ?? resolutions.hd;

    setResolution(resolution);
    __internal__hideLauncher();

    hmrAvailable = true;
    return;
  }

  debug("creating application");
  resolution = args.resolution ?? resolutions.hd;

  initInput();
  initAudio();
  initRenderer({ resolution });

  debug("created application");

  currentScene = args.initialScene;
  appIsRunning = true;

  debug("starting application");

  if (currentScene) {
    toggleLoader(true);
    setCurrentScene(currentScene);
    await startScene(currentScene);
    toggleLoader(false);
  }

  lastFrameTime = performance.now();

  requestAnimationFrame(processFrame);

  debug("started application");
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

/** Hides the launcher overlay div (Called in _start.ts) */
export function __internal__hideLauncher() {
  const launchDiv = document.querySelector("#__launcher")!;
  (launchDiv as HTMLDivElement).hidden = true;
}

/** @internal Processes a frame in the game loop */
async function processFrame() {
  try {
    if (appIsRunning) {
      const currentFrameTime = performance.now();
      const timeDelta = 0.001 * (currentFrameTime - lastFrameTime);
      lastFrameTime = currentFrameTime;

      setTimeDelta(timeDelta);

      freezeInputState();

      if (currentScene) {
        await updateScene(currentScene);
      }

      resetInputState();

      if (currentScene) {
        const cam = getCamera();
        const newCameraState = JSON.stringify(cam);

        if (cameraState !== newCameraState) {
          updateView(cam);
          cameraState = newCameraState;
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

        setCurrentScene(currentScene);
        await startScene(currentScene);

        stagedScene = null;

        toggleLoader(false);
      }

      hmrAvailable = false;

      requestAnimationFrame(processFrame);
    } else await dispose();
  } catch (err) {
    error("uncaught exception", err);
    await dispose();
  }
}

/** @internal Disposes the application before exit */
async function dispose() {
  debug("disposing application");

  if (currentScene) {
    await disposeScene(currentScene);
  }

  disposeInput();
  disposeRenderer();
  await disposeAudio();

  appIsRunning = false;

  debug("application disposed");
}

/** @internal Toggles the visibility of the loading div */
function toggleLoader(visible: boolean) {
  const loader = document.getElementById("__loader")!;
  loader.hidden = !visible;
}
