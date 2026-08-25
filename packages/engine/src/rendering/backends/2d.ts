import { Backend } from "@/rendering/backends/base";

type ContextState = Pick<
  CanvasRenderingContext2D,
  "fillStyle" | "strokeStyle" | "lineWidth" | "lineCap" | "lineJoin"
>;

const root = document.getElementById("__root")!;
const canvas = root.querySelector("canvas") as HTMLCanvasElement;
const c = canvas.getContext("2d");

if (!c) throw "unable to acquire canvas 2d context";

let canvasWidth = canvas.width;
let canvasHeight = canvas.height;
let state: ContextState | null = null;

function __internal__updateCanvasDimensions() {
  canvasWidth = canvas.width;
  canvasHeight = canvas.height;
}

window.addEventListener("resize", __internal__updateCanvasDimensions);

export const _2dBackend: Backend = {
  __internal__clearScreen(color: string) {
    saveAndResetContext();
    c.fillStyle = color;
    c.fillRect(0, 0, canvasWidth, canvasHeight);
    restoreContext();
  },
  __internal__drawLine(x1, y1, x2, y2, attrs) {
    saveAndResetContext();
    const _x1 = __internal__transformCoordinate(x1, "x");
    const _y1 = __internal__transformCoordinate(y1, "y");
    const _x2 = __internal__transformCoordinate(x2, "x");
    const _y2 = __internal__transformCoordinate(y2, "y");

    if (attrs?.color) c.strokeStyle = attrs.color;
    if (attrs?.thickness) c.lineWidth = attrs.thickness;
    if (attrs?.cap) c.lineCap = attrs.cap;
    if (attrs?.join) c.lineJoin = attrs.join;

    c.beginPath();
    c.moveTo(_x1, _y1);
    c.lineTo(_x2, _y2);
    c.closePath();
    c.stroke();
    restoreContext();
  },
  __internal__drawLineH(x1, x2, y, attrs) {
    this.__internal__drawLine(x1, y, x2, y, attrs);
  },
  __internal__drawLineV(x, y1, y2, attrs) {
    this.__internal__drawLine(x, y1, x, y2, attrs);
  },
};

/**
 * Transform a value into a coordinate system with origin is in the center of the screen,
 * with +x to the right and +y upwards
 */
function __internal__transformCoordinate(val: number, axis: "x" | "y") {
  if (axis === "x") return 0.5 * canvasWidth + val;
  else if (axis === "y") return 0.5 * canvasHeight - val;
  throw `invalid axis: "${axis}"`;
}

/** Saves the drawing state of the canvas context object and reset it */
function saveAndResetContext() {
  if (!c) return;

  state = {
    fillStyle: c.fillStyle,
    strokeStyle: c.strokeStyle,
    lineWidth: c.lineWidth,
    lineCap: c.lineCap,
    lineJoin: c.lineJoin,
  };
}

function restoreContext() {
  if (!c || !state) return;

  c.fillStyle = state.fillStyle;
  c.strokeStyle = state.strokeStyle;
  c.lineWidth = state.lineWidth;
  c.lineCap = state.lineCap;
  c.lineJoin = state.lineJoin;
}
