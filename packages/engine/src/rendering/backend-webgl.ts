import { Backend } from "@/rendering/backend";

let canvasWidth = 0;
let canvasHeight = 0;
let gl: WebGLRenderingContext | null = null;

export const __internal__webglBackend: Backend = {
  __internal__init(): void {
    const canvas = document.getElementById("__canvas") as HTMLCanvasElement;
    gl = canvas.getContext("webgl");

    function __internal__updateCanvasDimensions() {
      canvasWidth = canvas.width;
      canvasHeight = canvas.height;
    }

    window.addEventListener("resize", __internal__updateCanvasDimensions);
    __internal__updateCanvasDimensions();
  },
  __internal__clearScreen(color: string) {
  },
  __internal__drawLine(x1, y1, x2, y2, attrs) {

  },
  __internal__drawLineH(x1, x2, y, attrs) {
  },
  __internal__drawLineV(x, y1, y2, attrs) {
  },
  __internal__drawImage(image, x, y, w, h) {

  },
};

function __internal__ensureContext() {
  if (!gl) throw "unable to acquire canvas webgl context";
  return gl;
}
