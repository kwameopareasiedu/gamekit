import { debug } from "@/utils/helpers";
import { Backend, Bounds, Drawable, FlipAxis, Viewport } from "@/utils/types";
import { webglBackend } from "@/rendering/backend-webgl";
import { Resolution } from "@/core/settings";

const viewport: Viewport = [0, 0, 0, 0];
const backend: Backend = webglBackend;
const drawables: Drawable[] = [];

/** @internal Initializes the renderer module */
export function initRenderer(args: { resolution: Resolution }) {
  const canvas = document.getElementById("__canvas")! as HTMLCanvasElement;
  const aspect = args.resolution[0] / args.resolution[1];

  function updateViewport() {
    if (window.innerWidth >= window.innerHeight) {
      viewport[3] = window.innerHeight;
      viewport[2] = viewport[3] * aspect;

      if (viewport[2] > window.innerWidth) {
        viewport[2] = window.innerWidth;
        viewport[3] = viewport[2] / aspect;
      }
    } else {
      viewport[2] = window.innerWidth;
      viewport[3] = viewport[2] / aspect;

      if (viewport[3] > window.innerHeight) {
        viewport[3] = window.innerHeight;
        viewport[2] = viewport[3] * aspect;
      }
    }

    viewport[0] = 0.5 * (window.innerWidth - viewport[2]);
    viewport[1] = 0.5 * (window.innerHeight - viewport[3]);
    return viewport;
  }

  function handleCanvasResize() {
    canvas.width = Math.floor(window.innerWidth);
    canvas.height = Math.floor(window.innerHeight);
    backend.update({ viewport: updateViewport() });
  }

  window.addEventListener("resize", handleCanvasResize);

  canvas.width = Math.floor(window.innerWidth);
  canvas.height = Math.floor(window.innerHeight);
  backend.init({ canvas, viewport: updateViewport() });

  debug("initialized renderer backend");
}

/** @internal Executes accumulated commands */
export function flushRenderer() {
  backend.draw(drawables);
  drawables.splice(0, drawables.length);
}

/** Sets the clear color of the renderer */
export function setClearColor(color: string) {
  backend.update({ clearColor: color });
}

/** Retrieves information about the current backend */
export function getRendererInfo() {
  return backend.describe();
}

/** Draws an image with specified parameters */
export function drawImage(
  image: HTMLImageElement,
  pos: [number, number],
  rot: number,
  scale: [number, number],
  size: [number, number],
  layer: number,
  flip: FlipAxis,
  uv: Bounds,
) {
  drawables.push({ image, pos, rot, scale, size, layer, flip, uv });
}
