import { Backend } from "@/rendering/backend";
import { Viewport } from "@/utils/types";

let viewport: Viewport = [0, 0, 0, 0];
let gl: WebGL2RenderingContext | null = null;

const hexDecMap: Record<string, number> = {
  "0": 0,
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  a: 10,
  b: 11,
  c: 12,
  d: 13,
  e: 14,
  f: 15,
};

/** @internal A backend which renders to a canvas using WebGL */
export const webglBackend: Backend = {
  init({ viewport }): void {
    const canvas = document.getElementById("__canvas") as HTMLCanvasElement;
    gl = canvas.getContext("webgl2");

    if (!gl) throw "webgl2 not supported";

    this.updateViewport(viewport);
  },
  updateViewport(_viewport): void {
    gl?.enable(gl.SCISSOR_TEST);
    gl?.scissor(..._viewport);
    gl?.clearColor(0.0, 0.0, 0.0, 1);
    gl?.clear(gl.COLOR_BUFFER_BIT);
    gl?.disable(gl.SCISSOR_TEST);
    gl?.viewport(..._viewport);

    viewport = _viewport;
  },
  clearScreen(color) {
    const gl = ensureContext();

    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(...viewport);
    gl.clearColor(...transformColor(color));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
  },
  drawLine(x1, y1, x2, y2, attrs) {},
  drawLineH(x1, x2, y, attrs) {},
  drawLineV(x, y1, y2, attrs) {},
  drawImage(image, x, y, w, h) {},
};

/** @internal Asserts that the `WebGL2RenderingContext` object is not null */
function ensureContext() {
  if (!gl) throw "unable to acquire canvas webgl context";
  return gl;
}

/** @internal Transforms a hex color string into a RGBA tuple ranging from 0 to 1 */
function transformColor(color: string) {
  if (!color.startsWith("#")) throw `color must begin with #: ${color}`;
  if (![6, 8].includes(color.substring(1).length))
    throw `invalid color format must #xxxxxx or #xxxxxxxx: ${color}`;

  const colorValue = color.toLowerCase().substring(1);
  const [hexR, hexG, hexB, hexA] = [
    colorValue.slice(0, 2),
    colorValue.slice(2, 4),
    colorValue.slice(4, 6),
    colorValue.slice(6, 8) || "ff",
  ];

  const red = (16 * hexDecMap[hexR[0]] + hexDecMap[hexR[1]]) / 255.0;
  const green = (16 * hexDecMap[hexG[0]] + hexDecMap[hexG[1]]) / 255.0;
  const blue = (16 * hexDecMap[hexB[0]] + hexDecMap[hexB[1]]) / 255.0;
  const alpha = (16 * hexDecMap[hexA[0]] + hexDecMap[hexA[1]]) / 255.0;

  return [red, green, blue, alpha] as const;
}

/** @internal Creates vertex and fragment shaders and links to a new shader program */
function createShaderProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
) {
  const vs = createShader(gl, vertexSource, gl.VERTEX_SHADER);
  const fs = createShader(gl, fragmentSource, gl.FRAGMENT_SHADER);
  const program = gl.createProgram();

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw "shader program linkage failed";
  }

  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

/** @internal Creates and compiles GLSL source code into a shader */
function createShader(gl: WebGL2RenderingContext, src: string, type: number) {
  const shader = gl.createShader(type);
  if (!shader) throw "unable to create shader";

  gl.shaderSource(shader, src);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    throw `shader compilation failed: ${type}`;
  }

  return shader;
}
