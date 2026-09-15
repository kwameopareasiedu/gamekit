import { mat4 } from "wgpu-matrix";
import { debug, error } from "@/utils/helpers";
import { Backend, Viewport } from "@/core/renderer";
import { TextureAtlas } from "@/utils/atlas";

type RGBA = [number, number, number, number];

const MAX_TEXTURE_SIZE = 2048;
const MAX_SPRITE_PER_BATCH = 250;
const FLOAT_SIZE = Float32Array.BYTES_PER_ELEMENT;
const QUAD_ATTRS = 4; // x, y, u, v
const QUAD_ATTRS_STRIDE = QUAD_ATTRS * FLOAT_SIZE;
const INSTANCE_ATTRS = 9; // u0, v0, u1, v1, tx, ty, r, sx, sy
const INSTANCE_ATTRS_STRIDE = INSTANCE_ATTRS * FLOAT_SIZE;
const DEFAULT_VERT_SRC = `#version 300 es
  layout(location=0) in vec2  a_position;
  layout(location=1) in vec2  a_uv;

  layout(location=2) in vec4  a_atlas_bounds;
  layout(location=3) in vec2  a_translate;
  layout(location=4) in float a_rotation;
  layout(location=5) in vec2  a_scale;
  
  uniform mat4 u_projection;
  uniform mat4 u_view;
  
  out vec2 f_uv;
  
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
  }`;
const DEFAULT_FRAG_SRC = `#version 300 es
  precision highp float;

  in vec2 f_uv;
  
  out vec4 color;
  
  uniform sampler2D u_tex;
  
  void main() {
    color = texture(u_tex, f_uv);
  }`;

const HEX_DEC_MAP: Record<string, number> = {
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
const UP = [0, 1, 0];

const instanceData = new Float32Array(INSTANCE_ATTRS * MAX_SPRITE_PER_BATCH);
const projectionMatrix = mat4.identity();
const viewMatrix = mat4.identity();
const textureBuffers: WebGLTexture[] = [];

let gl: WebGL2RenderingContext | null = null;
let vao: WebGLVertexArrayObject | null = null;
let quadBuffer: WebGLBuffer | null = null;
let instanceBuffer: WebGLBuffer | null = null;
let shaderProgram: WebGLProgram | null = null;
let projectionMatUniformLoc: WebGLUniformLocation | null = null;
let viewMatUniformLoc: WebGLUniformLocation | null = null;
let textureUniformLoc: WebGLUniformLocation | null = null;
let viewport: Viewport = [0, 0, 0, 0];
let clearColor: RGBA = [0, 0, 0, 1];
let atlas: TextureAtlas | null = null;

/** @internal A backend which renders to a canvas using WebGL */
export const webglBackend: Backend = {
  describe() {
    const gl = ensureContext();

    const maxTextureSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), MAX_TEXTURE_SIZE);

    return { maxTextureSize: maxTextureSize };
  },
  init({ canvas, viewport, resolution }): void {
    if (!gl) gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) throw new Error("webgl2 not supported");

    this.update({ viewport, resolution });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    vao = gl.createVertexArray();
    quadBuffer = gl.createBuffer();
    instanceBuffer = gl.createBuffer();
    shaderProgram = createProgram(gl, DEFAULT_VERT_SRC, DEFAULT_FRAG_SRC);
    projectionMatUniformLoc = gl.getUniformLocation(shaderProgram, "u_projection");
    viewMatUniformLoc = gl.getUniformLocation(shaderProgram, "u_view");
    textureUniformLoc = gl.getUniformLocation(shaderProgram, "u_tex");

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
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

    gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, instanceData, gl.DYNAMIC_DRAW);

    gl.bindVertexArray(vao);

    gl.enableVertexAttribArray(0); // a_position
    gl.enableVertexAttribArray(1); // a_uv
    gl.enableVertexAttribArray(2); // a_atlas_bounds
    gl.enableVertexAttribArray(3); // a_translate
    gl.enableVertexAttribArray(4); // a_rotation
    gl.enableVertexAttribArray(5); // a_scale

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, QUAD_ATTRS_STRIDE, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, QUAD_ATTRS_STRIDE, 2 * FLOAT_SIZE);

    gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 0);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 4 * FLOAT_SIZE);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 6 * FLOAT_SIZE);
    gl.vertexAttribPointer(5, 2, gl.FLOAT, false, INSTANCE_ATTRS_STRIDE, 7 * FLOAT_SIZE);

    gl.vertexAttribDivisor(0, 0);
    gl.vertexAttribDivisor(1, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.vertexAttribDivisor(3, 1);
    gl.vertexAttribDivisor(4, 1);
    gl.vertexAttribDivisor(5, 1);
    debug("initialized webgl backend");
  },
  update({ viewport: vp, resolution: rs, clearColor: cc, atlas: at, camera: cam }) {
    if (cc) clearColor = transformColor(cc);

    if (vp) {
      gl?.clearColor(0, 0, 0, 1);
      gl?.clear(gl.COLOR_BUFFER_BIT);
      gl?.viewport(...vp);

      viewport = vp;
      debug("updated webgl viewport");
    }

    if (rs) {
      const [hw, hh] = [0.5 * rs[0], 0.5 * rs[1]];
      mat4.ortho(-hw, hw, -hh, hh, -1, 1, projectionMatrix);
      debug("updated webgl projection matrix");
    }

    if (at && gl) {
      // Unbind and delete the current texture buffers
      for (let i = 0; i < textureBuffers.length; i++) {
        const textureBuffer = textureBuffers[i];
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.deleteTexture(textureBuffer);
      }

      textureBuffers.length = 0;

      if (at.textures.length > gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS))
        throw new Error("atlas textures exceed max GPU texture units");

      for (let i = 0; i < at.textures.length; i++) {
        const texture = at.textures[i];
        const textureBuffer = gl.createTexture();

        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textureBuffer);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        //        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);

        textureBuffers.push(textureBuffer);
      }

      atlas = at;
      debug("updated webgl textures");
    }

    if (cam) {
      mat4.identity(viewMatrix);
      mat4.scale(viewMatrix, [cam.zoom, cam.zoom, 1], viewMatrix);
      mat4.rotate(viewMatrix, UP, -cam.rot, viewMatrix);
      mat4.translate(viewMatrix, [-cam.x, -cam.y, 1], viewMatrix);
    }
  },
  draw(drawables) {
    const gl = ensureContext();

    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(...viewport);
    gl.clearColor(...clearColor);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);

    if (!atlas) throw new Error("atlas required for rendering");
    if (drawables.length === 0) return;

    for (const layer of drawables) {
      if (!layer) continue;

      let drawableCount = 0;
      let lastAtlasTextureIndex = -1;

      for (const drawable of layer) {
        const rect = atlas.info[drawable.image.src];
        const atlasTextureIndex = rect.l;
        if (lastAtlasTextureIndex === -1) lastAtlasTextureIndex = atlasTextureIndex;

        const shouldFlush =
          atlasTextureIndex !== lastAtlasTextureIndex || drawableCount === MAX_SPRITE_PER_BATCH;

        if (shouldFlush) {
          flush(gl, lastAtlasTextureIndex, drawableCount);
          lastAtlasTextureIndex = atlasTextureIndex;
          drawableCount = 0;
        }

        const bufferIdx = drawableCount * INSTANCE_ATTRS;
        const u0 = (rect.x + drawable.crop[0]) / MAX_TEXTURE_SIZE;
        const v0 = (rect.y + drawable.crop[1]) / MAX_TEXTURE_SIZE;
        const u1 = (rect.x + rect.w - drawable.crop[2]) / MAX_TEXTURE_SIZE;
        const v1 = (rect.y + rect.h - drawable.crop[3]) / MAX_TEXTURE_SIZE;

        //noinspection PointlessArithmeticExpressionJS
        instanceData[bufferIdx + 0] /* u0 */ = u0;
        instanceData[bufferIdx + 1] /* v0 */ = v0;
        instanceData[bufferIdx + 2] /* u1 */ = u1;
        instanceData[bufferIdx + 3] /* v1 */ = v1;
        instanceData[bufferIdx + 4] /* tx */ = drawable.pos[0];
        instanceData[bufferIdx + 5] /* ty */ = drawable.pos[1];
        instanceData[bufferIdx + 6] /* r  */ = drawable.rot;
        instanceData[bufferIdx + 7] /* sx */ = drawable.size[0] * drawable.scale[0];
        instanceData[bufferIdx + 8] /* sy */ = drawable.size[1] * drawable.scale[1];

        drawableCount++;
      }

      if (drawableCount > 0) {
        flush(gl, lastAtlasTextureIndex, drawableCount);
      }
    }
  },
  dispose() {
    const gl = ensureContext();

    for (let i = 0; i < textureBuffers.length; i++) {
      const textureBuffer = textureBuffers[i];
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.deleteTexture(textureBuffer);
    }

    debug("disposed webgl backend");
  },
};

/** @internal Asserts that the `WebGL2RenderingContext` object is not null */
function ensureContext() {
  if (!gl) throw new Error("unable to acquire canvas webgl context");
  return gl;
}

/** @internal Executes an instanced draw call */
function flush(gl: WebGL2RenderingContext, atlasTextureIndex: number, instances: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceData);

  gl.useProgram(shaderProgram);
  gl.uniformMatrix4fv(projectionMatUniformLoc, false, projectionMatrix);
  gl.uniformMatrix4fv(viewMatUniformLoc, false, viewMatrix);
  gl.uniform1i(textureUniformLoc, atlasTextureIndex);

  gl.bindVertexArray(vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instances);
}

/** @internal Transforms a hex color string into a RGBA tuple ranging from 0 to 1 */
function transformColor(color: string) {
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

/** @internal Creates vertex and fragment shaders and links to a new shader program */
function createProgram(gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string) {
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

/** @internal Creates and compiles GLSL source code into a shader */
function createShader(gl: WebGL2RenderingContext, src: string, type: number) {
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
