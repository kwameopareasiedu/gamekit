import { Backend } from "@/rendering/backend";

type ContextState = Pick<
  CanvasRenderingContext2D,
  "fillStyle" | "strokeStyle" | "lineWidth" | "lineCap" | "lineJoin"
>;

let canvasWidth = 0;
let canvasHeight = 0;
let c: CanvasRenderingContext2D | null = null;
let state: ContextState | null = null;

/** @internal A backend which renders using a canvas 2D rendering context */
export const _2dBackend: Backend = {
  init(): void {
    const canvas = document.getElementById("__canvas") as HTMLCanvasElement;
    c = canvas.getContext("2d");

    function updateCanvasDimensions() {
      canvasWidth = canvas.width;
      canvasHeight = canvas.height;
    }

    window.addEventListener("resize", updateCanvasDimensions);
    updateCanvasDimensions();
  },
  updateViewport() {},
  clearScreen(color: string) {
    saveAndResetContext();

    const c = ensureContext();
    c.fillStyle = color;
    c.fillRect(0, 0, canvasWidth, canvasHeight);

    restoreContext();
  },
  drawLine(x1, y1, x2, y2, attrs) {
    saveAndResetContext();

    const c = ensureContext();
    const _x1 = transformCoordinate(x1, "x");
    const _y1 = transformCoordinate(y1, "y");
    const _x2 = transformCoordinate(x2, "x");
    const _y2 = transformCoordinate(y2, "y");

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
  drawLineH(x1, x2, y, attrs) {
    this.drawLine(x1, y, x2, y, attrs);
  },
  drawLineV(x, y1, y2, attrs) {
    this.drawLine(x, y1, x, y2, attrs);
  },
  drawImage(image, x, y, w, h) {
    saveAndResetContext();

    const c = ensureContext();

    c.drawImage(
      image,
      0,
      0,
      image.width,
      image.height,
      transformCoordinate(x, "x") - 0.5 * w,
      transformCoordinate(y, "y") - 0.5 * h,
      w,
      h,
    );

    restoreContext();
  },
};

/** @internal Asserts that the `CanvasRenderingContext2D` object is not null */
function ensureContext() {
  if (!c) throw "unable to acquire canvas 2d context";
  return c;
}

/**
 * @internal Transform a value into a coordinate system with origin is in the center of the screen,
 * with +x to the right and +y upwards
 */
function transformCoordinate(val: number, axis: "x" | "y") {
  if (axis === "x") return 0.5 * canvasWidth + val;
  else if (axis === "y") return 0.5 * canvasHeight - val;
  throw `invalid axis: "${axis}"`;
}

/** @internal Saves the drawing state of the canvas context object and resets it */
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

/** @internal Restores the state of the `CanvasRenderingContext2D` */
function restoreContext() {
  if (!c || !state) return;

  c.fillStyle = state.fillStyle;
  c.strokeStyle = state.strokeStyle;
  c.lineWidth = state.lineWidth;
  c.lineCap = state.lineCap;
  c.lineJoin = state.lineJoin;
}
