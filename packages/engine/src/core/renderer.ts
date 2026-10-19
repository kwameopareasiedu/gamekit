import { debug } from "@/utils/helpers";
import { webglBackend } from "@/rendering/webgl";
import { Resolution } from "@/core/settings";
import { ImageAtlas } from "@/utils/atlas";

import { Flip } from "@/types/prefabs";
import { Camera } from "@/core/camera";
import { Bounds } from "@/utils/math";

/** Represents the drawable bounds of the canvas */
export type Viewport = Bounds;

// prettier-ignore
/** Represents supported webgl shader uniform types */
export type ShaderUniformType =
  | "float" | "vec2" | "vec2v" | "vec3" | "vec3v" | "vec4" | "vec4v"
  | "int" | "ivec2" | "ivec2v" | "ivec3" | "ivec3v" | "ivec4" | "ivec4v"
  | "uint" | "uivec2" | "uivec2v" | "uivec3" | "uivec3v" | "uivec4" | "uivec4v"
  | "bool" | "bvec2" | "bvec2v" | "bvec3" | "bvec3v" | "bvec4" | "bvec4v"
  | "sampler"
  | "mat2x2" | "mat2x3" | "mat2x4"
  | "mat3x2" | "mat3x3" | "mat3x4"
  | "mat4x2" | "mat4x3" | "mat4x4";

export interface ShaderUniformArgs {
  float: [v: number];
  vec2: [x: number, y: number];
  vec2v: [v: Float32Array, offset?: number, length?: number];
  vec3: [x: number, y: number, z: number];
  vec3v: [v: Float32Array, offset?: number, length?: number];
  vec4: [x: number, y: number, z: number, w: number];
  vec4v: [v: Float32Array, offset?: number, length?: number];
  int: [v: number];
  ivec2: [x: number, y: number];
  ivec2v: [v: Float32Array, offset?: number, length?: number];
  ivec3: [x: number, y: number, z: number];
  ivec3v: [v: Float32Array, offset?: number, length?: number];
  ivec4: [x: number, y: number, z: number, w: number];
  ivec4v: [v: Float32Array, offset?: number, length?: number];
  uint: [v: number];
  uivec2: [x: number, y: number];
  uivec2v: [v: Float32Array, offset?: number, length?: number];
  uivec3: [x: number, y: number, z: number];
  uivec3v: [v: Float32Array, offset?: number, length?: number];
  uivec4: [x: number, y: number, z: number, w: number];
  uivec4v: [v: Float32Array, offset?: number, length?: number];
  bool: [b: number];
  bvec2: [x: number, y: number];
  bvec2v: [v: Float32Array, offset?: number, length?: number];
  bvec3: [x: number, y: number, z: number];
  bvec3v: [v: Float32Array, offset?: number, length?: number];
  bvec4: [x: number, y: number, z: number, w: number];
  bvec4v: [v: Float32Array, offset?: number, length?: number];
  sampler: [v: number];
  mat2x2: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat2x3: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat2x4: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat3x2: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat3x3: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat3x4: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat4x2: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat4x3: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
  mat4x4: [transpose: boolean, v: Float32Array, offset?: number, length?: number];
}

/** Represents a backend which translates drawables into screen operations */
export interface Backend {
  /** Gets the backend's features */
  readonly describe: () => BackendInfo;
  /** Initializes the backend */
  readonly init: (args: {
    canvas: HTMLCanvasElement;
    resolution: Resolution;
    viewport: Viewport;
  }) => void;
  /** Updates the backend parameters */
  readonly update: (args: {
    clearColor?: string;
    resolution?: Resolution;
    viewport?: Viewport;
    atlas?: ImageAtlas;
    camera?: Camera;
  }) => void;
  /** Loads the fragment shader under the provided `id` */
  readonly loadShader: (id: string, src: string) => void;
  /** Activates the screen shader with the given `id`. Passing `null` deactivates all shaders */
  readonly activateShader: (id: string | null) => void;
  /** Sets the value of a uniform field within the active shader */
  readonly setShaderUniform: <S extends ShaderUniformType>(
    name: string,
    type: S,
    ...args: ShaderUniformArgs[S]
  ) => void;
  /** Executes a list of draw commands */
  readonly draw: (drawables: Drawable[][]) => void;
  /** Disposes the backend */
  readonly dispose: () => void;
}

/** Represents data that can be drawn to the screen */
export interface Drawable {
  readonly image: HTMLImageElement;
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
  readonly size: [number, number];
  readonly layer: number;
  readonly flip: Flip;
  readonly crop: Bounds;
}

/** Represents information about a rendering backend */
export interface BackendInfo {
  readonly maxTextureSize: number;
}

const viewport: Viewport = [0, 0, 0, 0];
const backend: Backend = webglBackend;
const drawables: Drawable[][] = [];

/** @internal Initializes the renderer module */
export function initRenderer(args: { resolution: Resolution }) {
  debug("initializing renderer module");

  const { resolution } = args;
  const ui = document.getElementById("__ui")! as HTMLDivElement;
  const canvas = document.getElementById("__canvas")! as HTMLCanvasElement;
  const aspect = resolution[0] / resolution[1];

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

  function handleWindowResize() {
    const viewport = updateViewport();
    ui.style.left = `${viewport[0]}px`;
    ui.style.top = `${viewport[1]}px`;
    ui.style.width = `${viewport[2]}px`;
    ui.style.height = `${viewport[3]}px`;

    canvas.width = Math.floor(window.innerWidth);
    canvas.height = Math.floor(window.innerHeight);
    backend.update({ viewport });
  }

  window.addEventListener("resize", handleWindowResize);

  const _viewport = updateViewport();
  ui.style.left = `${_viewport[0]}px`;
  ui.style.top = `${_viewport[1]}px`;
  ui.style.width = `${_viewport[2]}px`;
  ui.style.height = `${_viewport[3]}px`;

  canvas.width = Math.floor(window.innerWidth);
  canvas.height = Math.floor(window.innerHeight);
  backend.init({ canvas, viewport: viewport, resolution });

  debug("initialized renderer module");
}

/** @internal Executes accumulated commands */
export function flushRenderer() {
  backend.draw(drawables);
  drawables.length = 0;
}

/** @internal Disposes the renderer module */
export function disposeRenderer() {
  debug("disposing renderer module");

  backend.dispose();

  drawables.length = 0;

  debug("disposed renderer module");
}

/** Sets the clear color of the renderer */
export function setClearColor(color: string) {
  backend.update({ clearColor: color });
}

/** Loads a screen fragment shader */
export function loadShader(id: string, src: string) {
  backend.loadShader(id, src);
}

/** Activates the screen shader with the given `id`. Passing `null` deactivates all shaders */
export function activateShader(id: string | null) {
  backend.activateShader(id);
}

/** Sets the value of a uniform field within the active shader */
export function setShaderUniform<S extends ShaderUniformType>(
  name: string,
  type: S,
  ...args: ShaderUniformArgs[S]
) {
  backend.setShaderUniform(name, type, ...args);
}

/** @internal Uploads the texture atlas to the backend for further rendering */
export function setTextureAtlas(atlas: ImageAtlas) {
  backend.update({ atlas });
}

/** @internal Updates the resolution of the renderer */
export function setResolution(resolution: Resolution) {
  backend.update({ resolution });
}

/** @internal Updates the view matrix of the backend with the camera */
export function updateView(camera: Camera) {
  backend.update({ camera });
}

/** @internal Retrieves information about the current backend */
export function getRendererInfo() {
  return backend.describe();
}

/** @internal Draws an image with specified parameters */
export function drawImage(
  image: HTMLImageElement,
  pos: [number, number],
  rot: number,
  scale: [number, number],
  size: [number, number],
  layer: number,
  flip: Flip,
  crop: Bounds,
) {
  if (!drawables[layer]) drawables[layer] = [];
  drawables[layer].push({ image, pos, rot, scale, size, layer, flip, crop });
}
