import { debug, error } from "@/utils/helpers";
import { Resolution } from "@/core/settings";
import { ImageAtlas } from "@/utils/atlas";
import { Camera } from "@/core/camera";
import { Bounds, randString } from "@/utils/math";
import { Flip } from "@/utils/types";
import { mat4 } from "wgpu-matrix";

/** Represents the drawable bounds of the canvas */
type Viewport = Bounds;

/** Represents a 4-channel color */
type RGBA = [number, number, number, number];

// prettier-ignore
/** Represents supported webgl shader uniform types */
type UniformType =
  | "float" | "vec2" | "vec2v" | "vec3" | "vec3v" | "vec4" | "vec4v"
  | "int" | "ivec2" | "ivec2v" | "ivec3" | "ivec3v" | "ivec4" | "ivec4v"
  | "uint" | "uivec2" | "uivec2v" | "uivec3" | "uivec3v" | "uivec4" | "uivec4v"
  | "bool" | "bvec2" | "bvec2v" | "bvec3" | "bvec3v" | "bvec4" | "bvec4v"
  | "sampler"
  | "mat2x2" | "mat2x3" | "mat2x4"
  | "mat3x2" | "mat3x3" | "mat3x4"
  | "mat4x2" | "mat4x3" | "mat4x4";

/** Represents a map of webgl shader uniform types to their parameter types */
interface UniformParams {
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

/** Represents a shader uniform */
interface Uniform<T extends UniformType> {
  /** The shader uniform name in the source code */
  name: string;
  /** The shader uniform type */
  type: T;
  /** The current parameters of the uniform */
  value?: UniformParams[T];
  /** The uniform location within the shader */
  location: WebGLUniformLocation | null;
}

/** Represents a shader */
export interface Shader<U extends Record<string, UniformType>> {
  /** The screen shader id */
  readonly id: string;
  /** The screen shader type */
  readonly type: "screen" | "object";
  /** The fragment source string */
  readonly fragSrc: string;
  /** @internal The associated webgl program */
  readonly program: WebGLProgram | null;
  /** @internal Uniform location of the projection matrix texture in the shader */
  readonly projectionUniform: Uniform<"mat4x4">;
  /** @internal Uniform location of the view matrix texture in the shader */
  readonly viewUniform: Uniform<"mat4x4">;
  /** @internal Uniform location of the sampler texture in the shader */
  readonly textureUniform: Uniform<"sampler">;
  /** @internal A map of custom uniform names to their uniform objects */
  readonly uniforms: { [K in keyof U]: Uniform<U[K]> };
  /** @internal Indicates that custom uniforms have changed and need to be updated */
  dirty: boolean;
}

/** Represents data that can be drawn to the screen */
interface Drawable {
  readonly image: HTMLImageElement;
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
  readonly size: [number, number];
  readonly offset: [number, number];
  readonly layer: number;
  readonly flip: Flip;
  readonly crop: Bounds;
  readonly opacity: number;
  readonly shader: Shader<Any> | null;
}

const MAX_TEXTURE_SIZE = 2048;
const INSTANCE_BATCH_SIZE = 1024;
const FLOAT_SIZE = Float32Array.BYTES_PER_ELEMENT;
const QUAD_ATTRS = 4; // x, y, u, v
const QUAD_ATTRS_STRIDE = QUAD_ATTRS * FLOAT_SIZE;
const INSTANCE_ATTRS = 10; // u0, v0, u1, v1, tx, ty, r, sx, sy, op
const INSTANCE_ATTRS_STRIDE = INSTANCE_ATTRS * FLOAT_SIZE;
const DEFAULT_OBJECT_VERT_SRC = `#version 300 es
layout(location=0) in vec2  a_position;
layout(location=1) in vec2  a_uv;

layout(location=2) in vec4  a_atlas_bounds;
layout(location=3) in vec2  a_translate;
layout(location=4) in float a_rotation;
layout(location=5) in vec2  a_scale;

layout(location=6) in float a_opacity;

uniform mat4 u_projection;
uniform mat4 u_view;

out vec2 f_uv;
out float f_opacity;

void main() {
  float cs = cos(-a_rotation);
  float sn = sin(-a_rotation);
  vec2 scaled = a_position * a_scale;
  vec2 rotated = vec2(scaled.x * cs - scaled.y * sn, scaled.x * sn + scaled.y * cs);
  vec2 world_pos = rotated + a_translate;

  gl_Position = u_projection * u_view * vec4(world_pos, 0, 1);
  
  vec2 uv0 = a_atlas_bounds.xy;
  vec2 uv1 = a_atlas_bounds.zw;
  
  f_uv = mix(uv0, uv1, a_uv);
  f_opacity = a_opacity;
}`;
const DEFAULT_OBJECT_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 f_uv;
in float f_opacity;

out vec4 color;

uniform sampler2D u_tex;

void main() {
  vec4 col = texture(u_tex, f_uv);
  color = vec4(col.rgb, col.a * f_opacity);
}`;
const DEFAULT_SCREEN_VERT_SRC = `#version 300 es
layout(location=0) in vec2 a_position;
layout(location=1) in vec2 a_uv;

out vec2 f_uv;

void main() {
  gl_Position = vec4(a_position, 0, 1);
  f_uv = a_uv;
}`;
const DEFAULT_SCREEN_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;

void main() {
  color = texture(u_tex, f_uv);
}`;
// prettier-ignore
const HEX_DEC_MAP: Record<string, number> = {
  "0":  0, "1":  1, "2":  2, "3":  3, "4":  4, "5":  5, "6": 6, "7": 7, "8": 8, "9": 9,
  "a": 10, "b": 11, "c": 12, "d": 13, "e": 14, "f": 15
};
const UP = [0, 0, 1];

const viewport: Viewport = [0, 0, 0, 0];
const drawables: Drawable[][] = [];
const objectInstanceData = new Float32Array(INSTANCE_ATTRS * INSTANCE_BATCH_SIZE);
const projectionMatrix = mat4.identity();
const viewMatrix = mat4.identity();
const textures: WebGLTexture[] = [];
const screenShaders: Record<string, Shader<Any>> = {};
const objectShaders: Record<string, Shader<Any>> = {};

let gl: WebGL2RenderingContext | null = null;
let objectVao: WebGLVertexArrayObject | null = null;
let objectInstanceDataBuffer: WebGLBuffer | null = null;
let defaultObjectShader: Shader<Any> | null = null;
let objectShader: Shader<Any> | null = null;
let screenBufferTextureIndex: number = -1;
let screenBuffer: WebGLFramebuffer | null = null;
let screenTexture: WebGLTexture | null = null;
let screenVao: WebGLBuffer | null = null;
let defaultScreenShader: Shader<Any> | null = null;
let screenShader: Shader<Any> | null = null;
let resolutionViewport: Viewport = [0, 0, 0, 0];
let screenViewport: Viewport = [0, 0, 0, 0];
let clearColor: RGBA = [0, 0, 0, 1];
let atlas: ImageAtlas | null = null;

/**
 * Returns the viewport bounds
 * @returns {Bounds} The viewport bounds
 */
export function getViewport(): Bounds {
  return viewport;
}

/**
 * Sets the clear color of the renderer
 * @param {string} color Hex color value (E.g: #ffd9a2 or #f3e499dd)
 */
export function setClearColor(color: string) {
  updateWebgl({ clearColor: color });
}

/**
 * Creates a screen shader with the provided fragment source
 * @param {string} fragSrc Fragment source string
 * @param {Record<string, Uniform>} uniformTypes Map of custom uniforms associated with the shader
 * @returns {Shader} The created screen shader
 */
export function createScreenShader<U extends Record<string, UniformType>>(
  fragSrc: string,
  uniformTypes?: U,
): Shader<U> {
  uniformTypes ??= {} as U;

  const uniforms = {} as Shader<U>["uniforms"];

  for (const name in uniformTypes) {
    const type = uniformTypes[name];
    uniforms[name] = { name, type, location: null };
  }

  const shader: Shader<U> = {
    id: randString(48),
    type: "screen",
    fragSrc: fragSrc,
    program: null,
    projectionUniform: { name: "u_projection", type: "mat4x4", location: null },
    viewUniform: { name: "u_view", type: "mat4x4", location: null },
    textureUniform: { name: "u_tex", type: "sampler", location: null },
    uniforms: uniforms,
    dirty: false,
  };

  if (gl) initShader(gl, shader);

  screenShaders[shader.id] = shader;
  return shader;
}

/**
 * Sets the given shader as the active screen shader. Passing `null` resets to the default shader
 * @param {Shader|null} shader The shader to set (or `null` for default shader)
 */
export function setScreenShader(shader: Shader<Any> | null) {
  const gl = ensureGlContext();
  screenShader = shader ?? defaultScreenShader;
  gl.useProgram(screenShader?.program ?? null);
  debug(`using "${screenShader?.id ?? "default"}" screen shader`);
}

/**
 * Creates a object shader with the provided fragment source
 * @param {string} fragSrc Fragment source string
 * @param {Record<string, Uniform>} uniformTypes Map of custom uniforms associated with the shader
 * @returns {Shader} The created object shader
 */
export function createObjectShader<U extends Record<string, UniformType>>(
  fragSrc: string,
  uniformTypes?: U,
): Shader<U> {
  uniformTypes ??= {} as U;

  const uniforms = {} as Shader<U>["uniforms"];

  for (const name in uniformTypes) {
    const type = uniformTypes[name];
    uniforms[name] = { name, type, location: null };
  }

  const shader: Shader<U> = {
    id: randString(48),
    type: "object",
    fragSrc: fragSrc,
    program: null,
    projectionUniform: { name: "u_projection", type: "mat4x4", location: null },
    viewUniform: { name: "u_view", type: "mat4x4", location: null },
    textureUniform: { name: "u_tex", type: "sampler", location: null },
    uniforms: uniforms,
    dirty: false,
  };

  if (gl) initShader(gl, shader);

  objectShaders[shader.id] = shader;
  return shader;
}

/**
 * Sets the value of a uniform within an object shader
 * @param {Shader} shader The object shader to update
 * @param {string} name Uniform variable name within the shader source
 * @param params Uniform params (based on the type)
 */
export function setShaderUniform<U extends Record<string, UniformType>, N extends keyof U>(
  shader: Shader<U>,
  name: N,
  ...params: UniformParams[U[N]]
) {
  if (!shader.uniforms[name])
    throw new Error(`"${String(name)}" not found in ${shader.type} shader`);
  shader.uniforms[name].value = params;
  shader.dirty = true;
}

/**
 * @internal Initializes the renderer module
 * @param args Init renderer arguments
 */
export function initRenderer(args: {
  /** Desired viewport resolution */
  resolution: Resolution;
}) {
  debug("initializing renderer module");

  const ui = document.getElementById("__ui")! as HTMLDivElement;
  const canvas = document.getElementById("__canvas")! as HTMLCanvasElement;
  const aspect = args.resolution[0] / args.resolution[1];

  /** Computes the viewport letterbox, making sure it fits inside the window dimensions */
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
    ui.style.left = `${Math.ceil(viewport[0])}px`;
    ui.style.top = `${Math.ceil(viewport[1])}px`;
    ui.style.width = `${Math.ceil(viewport[2])}px`;
    ui.style.height = `${Math.ceil(viewport[3])}px`;

    canvas.width = Math.ceil(window.innerWidth);
    canvas.height = Math.ceil(window.innerHeight);
    updateWebgl({ viewport });
  }

  window.addEventListener("resize", handleWindowResize);

  const _viewport = updateViewport();
  ui.style.left = `${Math.ceil(_viewport[0])}px`;
  ui.style.top = `${Math.ceil(_viewport[1])}px`;
  ui.style.width = `${Math.ceil(_viewport[2])}px`;
  ui.style.height = `${Math.ceil(_viewport[3])}px`;

  canvas.width = Math.ceil(window.innerWidth);
  canvas.height = Math.ceil(window.innerHeight);
  initWebgl(canvas, args.resolution, viewport);

  debug("initialized renderer module");
}

/**
 * @internal Updates the renderer parameters
 * @param args Update renderer arguments
 */
export function updateRenderer(args: {
  /** Webgl clear color */
  clearColor?: string;
  /** Desired viewport resolution */
  resolution?: Resolution;
  /** Letterbox viewport bounds */
  viewport?: Viewport;
  /** Atlas object to load into GPU texture memory */
  atlas?: ImageAtlas;
  /** Camera properties for updating the view matrix */
  camera?: Camera;
}) {
  updateWebgl(args);
}

/** @internal Draws accumulated drawables to the canvas */
export function flushRenderer() {
  const gl = ensureGlContext();

  gl.bindFramebuffer(gl.FRAMEBUFFER, screenBuffer);
  clearViewport(gl, resolutionViewport);
  gl.viewport(...resolutionViewport);

  if (drawables.length === 0 || !atlas) return;

  for (const layer of drawables) {
    if (!layer) continue;

    let drawableCount = 0;
    let atlasTextureIndex = atlas.info[layer[0].image.src].l;
    let shader = layer[0].shader;

    for (const drawable of layer) {
      const rect = atlas.info[drawable.image.src];

      /*
       * Flush the current batch if:
       * 1. The atlas layer of the current drawable differs from the last
       * 2. Shader id of the current drawable differs from the last
       * 3. Current instance batch has reached maximum capacity
       */
      const shouldFlush =
        atlasTextureIndex !== rect.l ||
        shader !== drawable.shader ||
        drawableCount === INSTANCE_BATCH_SIZE;

      if (shouldFlush) {
        setObjectShader(gl, shader);
        drawToBuffer(gl, atlasTextureIndex, drawableCount);
        atlasTextureIndex = rect.l;
        shader = drawable.shader;
        drawableCount = 0;
      }

      const bufferIdx = drawableCount * INSTANCE_ATTRS;
      const iu0 = (rect.x + drawable.crop[0]) / MAX_TEXTURE_SIZE;
      const iv0 = (rect.y + drawable.crop[1]) / MAX_TEXTURE_SIZE;
      const iu1 = iu0 + (drawable.crop[2] || rect.w) / MAX_TEXTURE_SIZE;
      const iv1 = iv0 + (drawable.crop[3] || rect.h) / MAX_TEXTURE_SIZE;
      const flipX = drawable.flip === "x" || drawable.flip === true;
      const flipY = drawable.flip === "y" || drawable.flip === true;

      const u0 = !flipX ? iu0 : iu1;
      const v0 = !flipY ? iv0 : iv1;
      const u1 = !flipX ? iu1 : iu0;
      const v1 = !flipY ? iv1 : iv0;

      //noinspection PointlessArithmeticExpressionJS
      objectInstanceData[bufferIdx + 0] /* u0 */ = u0;
      objectInstanceData[bufferIdx + 1] /* v0 */ = v0;
      objectInstanceData[bufferIdx + 2] /* u1 */ = u1;
      objectInstanceData[bufferIdx + 3] /* v1 */ = v1;
      objectInstanceData[bufferIdx + 4] /* tx */ = drawable.pos[0] + drawable.offset[0];
      objectInstanceData[bufferIdx + 5] /* ty */ = drawable.pos[1] + drawable.offset[1];
      objectInstanceData[bufferIdx + 6] /* r  */ = drawable.rot;
      objectInstanceData[bufferIdx + 7] /* sx */ = drawable.size[0] * drawable.scale[0];
      objectInstanceData[bufferIdx + 8] /* sy */ = drawable.size[1] * drawable.scale[1];
      objectInstanceData[bufferIdx + 9] /* op */ = drawable.opacity;

      drawableCount++;
    }

    if (drawableCount > 0) {
      setObjectShader(gl, shader);
      drawToBuffer(gl, atlasTextureIndex, drawableCount);
    }
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  clearViewport(gl, screenViewport);
  gl.viewport(...screenViewport);
  drawToCanvas(gl);

  drawables.length = 0;
}

/** @internal Disposes the renderer module */
export function disposeRenderer() {
  debug("disposing renderer module");

  const gl = ensureGlContext();

  for (let i = 0; i < textures.length; i++) {
    const textureBuffer = textures[i];
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.deleteTexture(textureBuffer);
  }

  textures.length = 0;

  for (const shaderId in screenShaders) {
    gl.deleteProgram(screenShaders[shaderId].program);
  }

  for (const shaderId in objectShaders) {
    gl.deleteProgram(objectShaders[shaderId].program);
  }

  gl.deleteProgram(defaultObjectShader!.program);
  gl.deleteProgram(defaultScreenShader!.program);

  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  drawables.length = 0;

  debug("disposed renderer module");
}

/**
 * @internal Buffers an image to be drawn with specified parameters
 * @param {HTMLImageElement} image Image data to draw
 * @param {[number, number]} pos Global position of image
 * @param {number} rot Global rotation of image (radian)
 * @param {[number, number]} scale Global size scale of image
 * @param {[number, number]} size Dimensions of image
 * @param {[number, number]} offset Offset of image
 * @param {number} layer Layer on which to draw the image (z-position)
 * @param {Flip} flip Indicates the flip status of the image (horizontal, vertical or both)
 * @param {Bounds} crop The region of the image to draw
 * @param {number} opacity The transparency value of the image (0 to 1)
 * @param {Shader|null} shader The shader to use for rendering
 */
export function bufferImage(
  image: HTMLImageElement,
  pos: [number, number],
  rot: number,
  scale: [number, number],
  size: [number, number],
  offset: [number, number],
  layer: number,
  flip: Flip,
  crop: Bounds,
  opacity: number,
  shader: Shader<Any> | null,
) {
  if (!drawables[layer]) drawables[layer] = [];

  drawables[layer].push({
    image: image,
    pos: pos,
    rot: rot,
    scale: scale,
    size: size,
    offset: offset,
    layer: layer,
    flip: flip,
    crop: crop,
    opacity: opacity,
    shader: shader,
  });
}

/**
 * @internal Returns the max supported texture size
 * @returns {number} The max supported texture size
 */
export function getMaxTextureSize(): number {
  const gl = ensureGlContext();
  return Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), MAX_TEXTURE_SIZE);
}

/**
 * @internal Creates the webgl context and initializes related parameters
 * @param {HTMLCanvasElement} canvas The HTML canvas to render to
 * @param {Resolution} resolution The desired viewport resolution
 * @param {Viewport} viewport The letterbox viewport bounds
 */
function initWebgl(canvas: HTMLCanvasElement, resolution: Resolution, viewport: Viewport): void {
  debug("initializing webgl backend");

  if (!gl) gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) throw new Error("webgl2 not supported");

  // Initialize shaders created before initWebgl was called
  Object.values({ ...screenShaders, ...objectShaders }).forEach((shader) => {
    initShader(gl!, shader);
  });

  screenBufferTextureIndex = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) - 1;
  if (screenBufferTextureIndex === -1) throw new Error("invalid screen buffer texture index");

  updateWebgl({ viewport, resolution });

  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  objectVao = gl.createVertexArray();
  objectInstanceDataBuffer = gl.createBuffer();
  defaultObjectShader = createObjectShader(DEFAULT_OBJECT_FRAG_SRC);
  objectShader = defaultObjectShader;

  const objectQuadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, objectQuadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    // prettier-ignore
    new Float32Array([
      -0.5,  0.5, 0, 0, // Top-left
      -0.5, -0.5, 0, 1, // Bottom-left
       0.5, -0.5, 1, 1, // Bottom-right

      -0.5,  0.5, 0, 0, // Top-left
       0.5, -0.5, 1, 1, // Bottom-right
       0.5,  0.5, 1, 0, // Top-right
    ]),
    gl.STATIC_DRAW,
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, objectInstanceDataBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, objectInstanceData, gl.DYNAMIC_DRAW);

  gl.bindVertexArray(objectVao);
  gl.enableVertexAttribArray(0); // a_position (quad)
  gl.enableVertexAttribArray(1); // a_uv (quad)
  gl.enableVertexAttribArray(2); // a_atlas_bounds (instance)
  gl.enableVertexAttribArray(3); // a_translate (instance)
  gl.enableVertexAttribArray(4); // a_rotation (instance)
  gl.enableVertexAttribArray(5); // a_scale (instance)
  gl.enableVertexAttribArray(6); // a_opacity (instance)

  gl.bindBuffer(gl.ARRAY_BUFFER, objectQuadBuffer);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, QUAD_ATTRS_STRIDE, 0);
  gl.vertexAttribDivisor(0, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, QUAD_ATTRS_STRIDE, 2 * FLOAT_SIZE);
  gl.vertexAttribDivisor(1, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, objectInstanceDataBuffer);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.vertexAttribPointer(3, 2, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 4 * FLOAT_SIZE);
  gl.vertexAttribDivisor(3, 1);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 6 * FLOAT_SIZE);
  gl.vertexAttribDivisor(4, 1);
  gl.vertexAttribPointer(5, 2, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 7 * FLOAT_SIZE);
  gl.vertexAttribDivisor(5, 1);
  gl.vertexAttribPointer(6, 1, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 9 * FLOAT_SIZE);
  gl.vertexAttribDivisor(6, 1);

  screenBuffer = createFrameBuffer(gl);
  screenTexture = gl.createTexture();
  screenVao = gl.createVertexArray();
  defaultScreenShader = createScreenShader(DEFAULT_SCREEN_FRAG_SRC);
  screenShader = defaultScreenShader;

  const screenQuadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, screenQuadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    // prettier-ignore
    new Float32Array([
      -1,  1, 0, 1, // Top-left
      -1, -1, 0, 0, // Bottom-left
       1, -1, 1, 0, // Bottom-right

      -1,  1, 0, 1, // Top-left
       1, -1, 1, 0, // Bottom-right
       1,  1, 1, 1, // Top-right
    ]),
    gl.STATIC_DRAW,
  );

  const res = resolution;
  gl.activeTexture(gl.TEXTURE0 + screenBufferTextureIndex);
  gl.bindTexture(gl.TEXTURE_2D, screenTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res[0], res[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, screenBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screenTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  gl.bindVertexArray(screenVao);
  gl.enableVertexAttribArray(0); // a_position
  gl.enableVertexAttribArray(1); // a_uv

  gl.bindBuffer(gl.ARRAY_BUFFER, screenQuadBuffer);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, true, QUAD_ATTRS_STRIDE, 0);
  gl.vertexAttribDivisor(0, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, true, QUAD_ATTRS_STRIDE, 2 * FLOAT_SIZE);
  gl.vertexAttribDivisor(1, 0);

  gl.bindVertexArray(null);

  debug("initialized webgl backend");
}

/**
 * @internal Updates the webgl parameters
 * @param args Update webgl arguments
 */
function updateWebgl(args: {
  /** WebGL clear color */
  clearColor?: string;
  /** Desired viewport resolution */
  resolution?: Resolution;
  /** Letterbox viewport bounds */
  viewport?: Viewport;
  /** Atlas object to load into GPU texture memory */
  atlas?: ImageAtlas;
  /** Camera properties for updating the view matrix */
  camera?: Camera;
}) {
  if (!gl) return;

  if (args.clearColor) {
    clearColor = transformColor(args.clearColor);
    debug("updated webgl clear color");
  }

  if (args.resolution) {
    const res = args.resolution;
    const hw = 0.5 * res[0];
    const hh = 0.5 * res[1];
    mat4.ortho(-hw, hw, -hh, hh, -1, 1, projectionMatrix);

    gl.activeTexture(gl.TEXTURE0 + screenBufferTextureIndex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res[0], res[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    resolutionViewport = [0, 0, ...res];
    debug("updated webgl resolution");
  }

  if (args.viewport) {
    screenViewport = [...args.viewport];
    debug("updated webgl viewport");
  }

  if (args.atlas) {
    // Unbind and delete the current texture buffers
    for (let i = 0; i < textures.length; i++) {
      const textureBuffer = textures[i];
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.deleteTexture(textureBuffer);
    }

    textures.length = 0;

    if (args.atlas.images.length > gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS))
      throw new Error("atlas textures exceed max webgl texture units");

    for (let i = 0; i < args.atlas.images.length; i++) {
      const image = args.atlas.images[i];
      const texture = gl.createTexture();

      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

      textures.push(texture);
    }

    atlas = args.atlas;
    debug("updated webgl textures");
  }

  if (args.camera) {
    mat4.identity(viewMatrix);
    mat4.scale(viewMatrix, [args.camera.zoom, args.camera.zoom, 1], viewMatrix);
    mat4.rotate(viewMatrix, UP, -args.camera.rot, viewMatrix);
    mat4.translate(viewMatrix, [-args.camera.pos[0], -args.camera.pos[1], 1], viewMatrix);
  }
}

/** @internal Asserts that the {@link WebGL2RenderingContext} object is not null */
function ensureGlContext() {
  if (!gl) throw new Error("unable to acquire canvas webgl context");
  return gl;
}

/**
 * @internal Clears the viewport of the current frame buffer
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {Viewport} viewport The viewport dimensions to clear
 */
function clearViewport(gl: WebGL2RenderingContext, viewport: Viewport) {
  gl.scissor(...viewport);
  gl.clearColor(...clearColor);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

/**
 * @internal Sets `shader` as the current object shader. If `shader` is `null`, the default object shader is set
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {Shader|null} shader The object shader to activate (or `null` for default shader)
 */
function setObjectShader(gl: WebGL2RenderingContext, shader: Shader<Any> | null) {
  objectShader = shader ?? defaultObjectShader;
  gl.useProgram(objectShader?.program ?? null);
}

/**
 * @internal Executes an instanced draw call to the current frame buffer
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {number} atlasTextureIndex The index of the texture the fragment shader samples from
 * @param {number} instances The number of instances to draw
 */
function drawToBuffer(gl: WebGL2RenderingContext, atlasTextureIndex: number, instances: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, objectInstanceDataBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, objectInstanceData);

  gl.useProgram(objectShader!.program);

  if (objectShader!.dirty) {
    for (const customUniformName in objectShader!.uniforms) {
      const { type, location, value } = objectShader!.uniforms[customUniformName];
      if (location && value) applyShaderUniform(gl, location, type, ...value);
    }

    objectShader!.dirty = false;
  }

  gl.uniformMatrix4fv(objectShader!.projectionUniform.location, false, projectionMatrix);
  gl.uniformMatrix4fv(objectShader!.viewUniform.location, false, viewMatrix);
  gl.uniform1i(objectShader!.textureUniform.location, atlasTextureIndex);

  gl.bindVertexArray(objectVao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instances);
}

/**
 * @internal Draws the screen framebuffer pixels to the canvas.
 * @internal NB: The screen framebuffer must be bound before calling this function
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 */
function drawToCanvas(gl: WebGL2RenderingContext) {
  gl.useProgram(screenShader!.program);

  if (screenShader!.dirty) {
    for (const customUniformName in screenShader!.uniforms) {
      const { type, location, value } = screenShader!.uniforms[customUniformName];
      if (location && value) applyShaderUniform(gl, location, type, ...value);
    }

    screenShader!.dirty = false;
  }

  gl.uniform1i(screenShader!.textureUniform.location, screenBufferTextureIndex);

  gl.bindVertexArray(screenVao);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

/**
 * @internal Initializes the internal webgl components of a shader object
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {Shader} shader The shader to initialize
 */
function initShader(gl: WebGL2RenderingContext, shader: Shader<Any>) {
  switch (shader.type) {
    case "screen": {
      const program = createShaderProgram(gl, DEFAULT_SCREEN_VERT_SRC, shader.fragSrc);
      shader.textureUniform.location = gl.getUniformLocation(program, shader.textureUniform.name);
      (shader as Writable<Shader<Any>>).program = program;
      break;
    }
    case "object": {
      const program = createShaderProgram(gl, DEFAULT_OBJECT_VERT_SRC, shader.fragSrc);
      shader.projectionUniform.location = gl.getUniformLocation(
        program,
        shader.projectionUniform.name,
      );
      shader.viewUniform.location = gl.getUniformLocation(program, shader.viewUniform.name);
      shader.textureUniform.location = gl.getUniformLocation(program, shader.textureUniform.name);
      (shader as Writable<Shader<Any>>).program = program;
      break;
    }
  }

  for (const uniformName in shader.uniforms) {
    shader.uniforms[uniformName].location = gl.getUniformLocation(shader.program!, uniformName);
  }
}

/**
 * @internal Creates a webgl shader program from vertex and fragment shaders source code
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {string} vertexSource The vertex shader source code
 * @param {string} fragmentSource The fragment shader source code
 * @returns {WebGLProgram} The compiled webgl shader program
 */
function createShaderProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): WebGLProgram {
  const vs = createShader(gl, vertexSource, gl.VERTEX_SHADER);
  const fs = createShader(gl, fragmentSource, gl.FRAGMENT_SHADER);
  const program = gl.createProgram();

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error("shader program linkage failed");
  }

  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

/**
 * @internal Creates and compiles GLSL source code into a webgl shader
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {string} src The shader source code
 * @param {number} type The shader type
 * @returns {WebGLShader} The compiles WebGL shader
 */
function createShader(gl: WebGL2RenderingContext, src: string, type: number): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("unable to create shader");

  gl.shaderSource(shader, src);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    throw new Error(`shader compilation failed: ${type}`);
  }

  return shader;
}

/**
 * @internal Creates a webgl framebuffer object
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @returns {WebGLFramebuffer} The newly created framebuffer object
 */
function createFrameBuffer(gl: WebGL2RenderingContext): WebGLFramebuffer {
  const frameBuffer = gl.createFramebuffer();
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error(`frame buffer creation failed: ${status}`);
  }

  return frameBuffer;
}

/**
 * @internal Applies the value of a uniform field to the active shader
 * @param {WebGL2RenderingContext} gl The webgl rendering context
 * @param {WebGLUniformLocation} loc Memory location of the shader uniform
 * @param {UniformType} type Uniform variable type within the shader source
 * @param params Uniform variable value (based on the type)
 */
function applyShaderUniform<S extends UniformType>(
  gl: WebGL2RenderingContext,
  loc: WebGLUniformLocation,
  type: S,
  ...params: UniformParams[S]
) {
  // prettier-ignore
  if (type === "float") gl.uniform1f(loc, ...(params as UniformParams["float"]));
  else if (type === "vec2") gl.uniform2f(loc, ...(params as UniformParams["vec2"]));
  else if (type === "vec2v") gl.uniform2fv(loc, ...(params as UniformParams["vec2v"]));
  else if (type === "vec3") gl.uniform3f(loc, ...(params as UniformParams["vec3"]));
  else if (type === "vec3v") gl.uniform3fv(loc, ...(params as UniformParams["vec3v"]));
  else if (type === "vec4") gl.uniform4f(loc, ...(params as UniformParams["vec4"]));
  else if (type === "vec4v") gl.uniform4fv(loc, ...(params as UniformParams["vec4v"]));
  else if (type === "int" || type === "bool" || type === "sampler") gl.uniform1i(loc, ...(params as UniformParams["int"]));
  else if (type === "ivec2" || type === "bvec2") gl.uniform2i(loc, ...(params as UniformParams["ivec2"]));
  else if (type === "ivec2v" || type === "bvec2v") gl.uniform2iv(loc, ...(params as UniformParams["ivec2v"]));
  else if (type === "ivec3" || type === "bvec3") gl.uniform3i(loc, ...(params as UniformParams["ivec3"]));
  else if (type === "ivec3v" || type === "bvec3v") gl.uniform3iv(loc, ...(params as UniformParams["ivec3v"]));
  else if (type === "ivec4" || type === "bvec4") gl.uniform4i(loc, ...(params as UniformParams["ivec4"]));
  else if (type === "ivec4v" || type === "bvec4v") gl.uniform4iv(loc, ...(params as UniformParams["ivec4v"]));
  else if (type === "uint") gl.uniform1ui(loc, ...(params as UniformParams["uint"]));
  else if (type === "uivec2") gl.uniform2ui(loc, ...(params as UniformParams["uivec2"]));
  else if (type === "uivec2v") gl.uniform2uiv(loc, ...(params as UniformParams["uivec2v"]));
  else if (type === "uivec3") gl.uniform3ui(loc, ...(params as UniformParams["uivec3"]));
  else if (type === "uivec3v") gl.uniform3uiv(loc, ...(params as UniformParams["uivec3v"]));
  else if (type === "uivec4") gl.uniform4ui(loc, ...(params as UniformParams["uivec4"]));
  else if (type === "uivec4v") gl.uniform4uiv(loc, ...(params as UniformParams["uivec4v"]));
  else if (type === "mat2x2") gl.uniformMatrix2fv(loc, ...(params as UniformParams["mat2x2"]));
  else if (type === "mat2x3") gl.uniformMatrix2x3fv(loc, ...(params as UniformParams["mat2x3"]));
  else if (type === "mat2x4") gl.uniformMatrix2x4fv(loc, ...(params as UniformParams["mat2x4"]));
  else if (type === "mat3x2") gl.uniformMatrix3x2fv(loc, ...(params as UniformParams["mat3x2"]));
  else if (type === "mat3x3") gl.uniformMatrix3fv(loc, ...(params as UniformParams["mat3x3"]));
  else if (type === "mat3x4") gl.uniformMatrix3x4fv(loc, ...(params as UniformParams["mat3x4"]));
  else if (type === "mat4x2") gl.uniformMatrix4x2fv(loc, ...(params as UniformParams["mat4x2"]));
  else if (type === "mat4x3") gl.uniformMatrix4x3fv(loc, ...(params as UniformParams["mat4x3"]));
  else if (type === "mat4x4") gl.uniformMatrix4fv(loc, ...(params as UniformParams["mat4x4"]));
}

/**
 * @internal Transforms a hex color string into an RGBA tuple ranging from 0 to 1
 * @param {string} color The Hex color string
 * @returns {RGBA} The RGBA tuple
 */
function transformColor(color: string): RGBA {
  if (!color.startsWith("#")) throw new Error(`color must begin with #: ${color}`);
  if (![6, 8].includes(color.substring(1).length))
    throw new Error(`invalid color format must be #xxxxxx or #xxxxxxxx: ${color}`);

  const colorValue = color.toLowerCase().substring(1);
  const [hexR, hexG, hexB, hexA] = [
    colorValue.slice(0, 2),
    colorValue.slice(2, 4),
    colorValue.slice(4, 6),
    colorValue.slice(6, 8) || "ff",
  ];

  const r = (16 * HEX_DEC_MAP[hexR[0]] + HEX_DEC_MAP[hexR[1]]) / 255.0;
  const g = (16 * HEX_DEC_MAP[hexG[0]] + HEX_DEC_MAP[hexG[1]]) / 255.0;
  const b = (16 * HEX_DEC_MAP[hexB[0]] + HEX_DEC_MAP[hexB[1]]) / 255.0;
  const a = (16 * HEX_DEC_MAP[hexA[0]] + HEX_DEC_MAP[hexA[1]]) / 255.0;

  return [r, g, b, a] as RGBA;
}
