import { Backend } from "@/rendering/backend";
import { clamp, info } from "@/utils/helpers";
import { Viewport } from "@/utils/types";
import { __internal__webglBackend } from "@/rendering/backend-webgl";

export type DrawCall =
  | { type: "clear-screen"; args: Parameters<Backend["__internal__clearScreen"]> }
  | { type: "draw-line"; args: Parameters<Backend["__internal__drawLine"]> }
  | { type: "draw-line-h"; args: Parameters<Backend["__internal__drawLineH"]> }
  | { type: "draw-line-v"; args: Parameters<Backend["__internal__drawLineV"]> }
  | { type: "draw-image"; args: Parameters<Backend["__internal__drawImage"]> };

const MAX_LAYERS = 64;

const backend: Backend = __internal__webglBackend;
const drawCalls: DrawCall[][] = Array(MAX_LAYERS)
  .fill(null)
  .map(() => []);
let selectedLayer = 0;

/**
 * Indicates that a render `action` be performed on the selected layer (0 to 63).
 *
 * _Layers with higher index are rendered in front of layers with lower index_
 */
export function onLayer(layer: number, action: () => void) {
  selectedLayer = clamp(layer, 0, MAX_LAYERS - 1);
  action();
  selectedLayer = 0;
}

/** Clears the screen with a color */
export function clearScreen(...args: Parameters<Backend["__internal__clearScreen"]>) {
  drawCalls[0].push({ type: "clear-screen", args });
}

/** Draws a line from `(x1, y1)` to `(x2, y2)` */
export function drawLine(...args: Parameters<Backend["__internal__drawLine"]>) {
  drawCalls[selectedLayer].push({ type: "draw-line", args });
}

/** Draws a horizontal line from `(x1, y)` to `(x2, y)` */
export function drawLineH(...args: Parameters<Backend["__internal__drawLineH"]>) {
  drawCalls[selectedLayer].push({ type: "draw-line-h", args });
}

/** Draws a vertical line from `(x, y1)` to `(x, y2)` */
export function drawLineV(...args: Parameters<Backend["__internal__drawLineV"]>) {
  drawCalls[selectedLayer].push({ type: "draw-line-v", args });
}

/** Draws a center-origin image at (x, y) with the specified width and height */
export function drawImage(...args: Parameters<Backend["__internal__drawImage"]>) {
  drawCalls[selectedLayer].push({ type: "draw-image", args });
}

/** Applies all draw calls to the window */
export function __internal__applyDrawCalls() {
  for (const layer of drawCalls) {
    for (const call of layer) {
      switch (call.type) {
        case "clear-screen":
          backend.__internal__clearScreen(...call.args);
          break;
        case "draw-line":
          backend.__internal__drawLine(...call.args);
          break;
        case "draw-line-h":
          backend.__internal__drawLineH(...call.args);
          break;
        case "draw-line-v":
          backend.__internal__drawLineV(...call.args);
          break;
        case "draw-image":
          backend.__internal__drawImage(...call.args);
          break;
      }
    }

    layer.splice(0, layer.length);
  }
}

/** Initializes the renderer module */
export function __internal__initRenderer(args: { viewport: Viewport }) {
  backend.__internal__init(args);
  info("initialized renderer backend");
}

/** Updates the viewport bounds of the renderer backend */
export function __internal__updateRendererViewport(viewport: Viewport) {
  backend.__internal__updateViewport(viewport);
  info("renderer viewport changed");
}
