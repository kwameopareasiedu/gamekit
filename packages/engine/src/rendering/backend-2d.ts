import { Backend } from "@/rendering/backend";

type ContextState = Pick<
  CanvasRenderingContext2D,
  "fillStyle" | "strokeStyle" | "lineWidth" | "lineCap" | "lineJoin"
>;

let canvasWidth = 0;
let canvasHeight = 0;
let c: CanvasRenderingContext2D | null = null;
let state: ContextState | null = null;

export const __internal__2dBackend: Backend = {
  __internal__init(): void {
    const canvas = document.getElementById("__canvas") as HTMLCanvasElement;
    c = canvas.getContext("2d");

    function __internal__updateCanvasDimensions() {
      canvasWidth = canvas.width;
      canvasHeight = canvas.height;
    }

    window.addEventListener("resize", __internal__updateCanvasDimensions);
    __internal__updateCanvasDimensions();
  },
  __internal__updateViewport() {},
  __internal__clearScreen(color: string) {
    __internal__saveAndResetContext();

    const c = __internal__ensureContext();
    c.fillStyle = color;
    c.fillRect(0, 0, canvasWidth, canvasHeight);

    __internal__restoreContext();
  },
  __internal__drawLine(x1, y1, x2, y2, attrs) {
    __internal__saveAndResetContext();

    const c = __internal__ensureContext();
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

    __internal__restoreContext();
  },
  __internal__drawLineH(x1, x2, y, attrs) {
    this.__internal__drawLine(x1, y, x2, y, attrs);
  },
  __internal__drawLineV(x, y1, y2, attrs) {
    this.__internal__drawLine(x, y1, x, y2, attrs);
  },
  __internal__drawImage(image, x, y, w, h) {
    __internal__saveAndResetContext();

    const c = __internal__ensureContext();

    c.drawImage(
      image,
      0,
      0,
      image.width,
      image.height,
      __internal__transformCoordinate(x, "x") - 0.5 * w,
      __internal__transformCoordinate(y, "y") - 0.5 * h,
      w,
      h,
    );

    __internal__restoreContext();
  },
};

function __internal__ensureContext() {
  if (!c) throw "unable to acquire canvas 2d context";
  return c;
}

/**
 * Transform a value into a coordinate system with origin is in the center of the screen,
 * with +x to the right and +y upwards
 */
function __internal__transformCoordinate(val: number, axis: "x" | "y") {
  if (axis === "x") return 0.5 * canvasWidth + val;
  else if (axis === "y") return 0.5 * canvasHeight - val;
  throw `invalid axis: "${axis}"`;
}

/** Saves the drawing state of the canvas context object and resets it */
function __internal__saveAndResetContext() {
  if (!c) return;

  state = {
    fillStyle: c.fillStyle,
    strokeStyle: c.strokeStyle,
    lineWidth: c.lineWidth,
    lineCap: c.lineCap,
    lineJoin: c.lineJoin,
  };
}

function __internal__restoreContext() {
  if (!c || !state) return;

  c.fillStyle = state.fillStyle;
  c.strokeStyle = state.strokeStyle;
  c.lineWidth = state.lineWidth;
  c.lineCap = state.lineCap;
  c.lineJoin = state.lineJoin;
}
