import { mat4 } from "wgpu-matrix";
import { debug, error, warn } from "@/utils/helpers";
import { Backend, ShaderUniformArgs, Viewport } from "@/core/renderer";
import { ImageAtlas } from "@/utils/atlas";

type RGBA = [number, number, number, number];

const MAX_TEXTURE_SIZE = 2048;
const MAX_SPRITE_PER_BATCH = 1000;
const FLOAT_SIZE = Float32Array.BYTES_PER_ELEMENT;
const QUAD_ATTRS = 4; // x, y, u, v
const QUAD_ATTRS_STRIDE = QUAD_ATTRS * FLOAT_SIZE;
const INSTANCE_ATTRS = 9; // u0, v0, u1, v1, tx, ty, r, sx, sy
const INSTANCE_ATTRS_STRIDE = INSTANCE_ATTRS * FLOAT_SIZE;
const BASE_OBJECT_VERT_SRC = `#version 300 es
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
const BASE_OBJECT_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;

void main() {
  color = texture(u_tex, f_uv);
}`;
const BASE_SCREEN_VERT_SRC = `#version 300 es
layout(location=0) in vec2  a_position;
layout(location=1) in vec2  a_uv;

out vec2 f_uv;

void main() {
  gl_Position = vec4(a_position, 0, 1);
  
//  f_uv = vec2(a_uv.x, 1.0 - a_uv.y);
  f_uv = a_uv;
}`;
const BASE_SCREEN_FRAG_SRC = `#version 300 es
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
const UP = [0, 0, 1];

const objectInstanceData = new Float32Array(INSTANCE_ATTRS * MAX_SPRITE_PER_BATCH);
const projectionMatrix = mat4.identity();
const viewMatrix = mat4.identity();
const textureBuffers: WebGLTexture[] = [];
const shaderPrograms: Record<string, WebGLProgram> = {};

let gl: WebGL2RenderingContext | null = null;
let objectVao: WebGLVertexArrayObject | null = null;
let objectQuadBuffer: WebGLBuffer | null = null;
let objectInstanceDataBuffer: WebGLBuffer | null = null;
let baseObjectShaderProgram: WebGLProgram | null = null;
let objectShaderProgram: WebGLProgram | null = null;
let objectProjectionMatUniformLoc: WebGLUniformLocation | null = null;
let objectViewMatUniformLoc: WebGLUniformLocation | null = null;
let objectTextureUniformLoc: WebGLUniformLocation | null = null;
let screenBuffer: WebGLFramebuffer | null = null;
let screenTexture: WebGLTexture | null = null;
let screenVao: WebGLBuffer | null = null;
let screenQuadBuffer: WebGLBuffer | null = null;
let screenShaderProgram: WebGLProgram | null = null;
let screenTextureUniformLoc: WebGLUniformLocation | null = null;
let baseScreenShaderProgram: WebGLProgram | null = null;
let resolutionViewport: Viewport = [0, 0, 0, 0];
let screenViewport: Viewport = [0, 0, 0, 0];
let clearColor: RGBA = [0, 0, 0, 1];
let atlas: ImageAtlas | null = null;

/** @internal A backend which renders to a canvas using WebGL */
export const webglBackend: Backend = {
  describe() {
    const gl = ensureGlContext();

    const maxTextureSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), MAX_TEXTURE_SIZE);

    return { maxTextureSize: maxTextureSize };
  },
  init({ canvas, resolution: res, viewport: vp }): void {
    if (!gl) gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) throw new Error("webgl2 not supported");

    debug("initializing webgl backend");
    this.update({ viewport: vp, resolution: res });

    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    objectVao = gl.createVertexArray();
    objectQuadBuffer = gl.createBuffer();
    objectInstanceDataBuffer = gl.createBuffer();
    baseObjectShaderProgram = createProgram(gl, BASE_OBJECT_VERT_SRC, BASE_OBJECT_FRAG_SRC);
    objectProjectionMatUniformLoc = gl.getUniformLocation(baseObjectShaderProgram, "u_projection");
    objectViewMatUniformLoc = gl.getUniformLocation(baseObjectShaderProgram, "u_view");
    objectTextureUniformLoc = gl.getUniformLocation(baseObjectShaderProgram, "u_tex");
    objectShaderProgram = baseObjectShaderProgram;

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
    gl.enableVertexAttribArray(0); // a_position
    gl.enableVertexAttribArray(1); // a_uv
    gl.enableVertexAttribArray(2); // a_atlas_bounds
    gl.enableVertexAttribArray(3); // a_translate
    gl.enableVertexAttribArray(4); // a_rotation
    gl.enableVertexAttribArray(5); // a_scale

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

    screenBuffer = createFrameBuffer(gl);
    screenTexture = gl.createTexture();
    screenVao = gl.createVertexArray();
    screenQuadBuffer = gl.createBuffer();
    baseScreenShaderProgram = createProgram(gl, BASE_SCREEN_VERT_SRC, BASE_SCREEN_FRAG_SRC);
    screenTextureUniformLoc = gl.getUniformLocation(baseScreenShaderProgram, "u_tex");
    screenShaderProgram = baseScreenShaderProgram;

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
  },
  update({ clearColor: cc, resolution: res, viewport: vp, atlas: at, camera: cam }) {
    if (!gl) return;

    if (cc) {
      clearColor = transformColor(cc);
      debug("updated webgl clear color");
    }

    if (res) {
      const hw = 0.5 * res[0];
      const hh = 0.5 * res[1];
      mat4.ortho(-hw, hw, -hh, hh, -1, 1, projectionMatrix);

      gl.bindTexture(gl.TEXTURE_2D, screenTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, res[0], res[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

      resolutionViewport = [0, 0, ...res];
      debug("updated webgl resolution");
    }

    if (vp) {
      screenViewport = [...vp];
      debug("updated webgl viewport");
    }

    if (at) {
      // Unbind and delete the current texture buffers
      for (let i = 0; i < textureBuffers.length; i++) {
        const textureBuffer = textureBuffers[i];
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.deleteTexture(textureBuffer);
      }

      textureBuffers.length = 0;

      if (at.images.length > gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS))
        throw new Error("atlas textures exceed max GPU texture units");

      for (let i = 0; i < at.images.length; i++) {
        const texture = at.images[i];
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
      mat4.translate(viewMatrix, [-cam.pos[0], -cam.pos[1], 1], viewMatrix);
    }
  },
  loadShader(id, src) {
    const gl = ensureGlContext();
    const shaderProgram = createProgram(gl, BASE_SCREEN_VERT_SRC, src);

    if (shaderPrograms[id]) delete shaderPrograms[id];
    shaderPrograms[id] = shaderProgram;
    debug(`loaded "${id}" shader`);
  },
  activateShader(ssId) {
    const gl = ensureGlContext();

    if (ssId === null) {
      screenShaderProgram = baseScreenShaderProgram;
      gl.useProgram(screenShaderProgram);
      screenTextureUniformLoc = gl.getUniformLocation(screenShaderProgram!, "u_tex");
      debug("using default screen shader");
    } else if (!shaderPrograms[ssId]) {
      warn(`shader: "${ssId}" not found`);
    } else {
      screenShaderProgram = shaderPrograms[ssId];
      gl.useProgram(screenShaderProgram);
      screenTextureUniformLoc = gl.getUniformLocation(screenShaderProgram!, "u_tex");
      debug(`using "${ssId}" screen shader`);
    }
  },
  setShaderUniform(name, type, ...args) {
    const gl = ensureGlContext();

    const loc = gl.getUniformLocation(screenShaderProgram!, name);
    if (!loc) return warn(`"${name}" (${type}) not found in active shader`);

    if (type === "float") {
      gl.uniform1f(loc, ...(args as ShaderUniformArgs["float"]));
    } else if (type === "vec2") {
      gl.uniform2f(loc, ...(args as ShaderUniformArgs["vec2"]));
    } else if (type === "vec2v") {
      gl.uniform2fv(loc, ...(args as ShaderUniformArgs["vec2v"]));
    } else if (type === "vec3") {
      gl.uniform3f(loc, ...(args as ShaderUniformArgs["vec3"]));
    } else if (type === "vec3v") {
      gl.uniform3fv(loc, ...(args as ShaderUniformArgs["vec3v"]));
    } else if (type === "vec4") {
      gl.uniform4f(loc, ...(args as ShaderUniformArgs["vec4"]));
    } else if (type === "vec4v") {
      gl.uniform4fv(loc, ...(args as ShaderUniformArgs["vec4v"]));
    } else if (type === "int" || type === "bool" || type === "sampler") {
      gl.uniform1i(loc, ...(args as ShaderUniformArgs["int"]));
    } else if (type === "ivec2" || type === "bvec2") {
      gl.uniform2i(loc, ...(args as ShaderUniformArgs["ivec2"]));
    } else if (type === "ivec2v" || type === "bvec2v") {
      gl.uniform2iv(loc, ...(args as ShaderUniformArgs["ivec2v"]));
    } else if (type === "ivec3" || type === "bvec3") {
      gl.uniform3i(loc, ...(args as ShaderUniformArgs["ivec3"]));
    } else if (type === "ivec3v" || type === "bvec3v") {
      gl.uniform3iv(loc, ...(args as ShaderUniformArgs["ivec3v"]));
    } else if (type === "ivec4" || type === "bvec4") {
      gl.uniform4i(loc, ...(args as ShaderUniformArgs["ivec4"]));
    } else if (type === "ivec4v" || type === "bvec4v") {
      gl.uniform4iv(loc, ...(args as ShaderUniformArgs["ivec4v"]));
    } else if (type === "uint") {
      gl.uniform1ui(loc, ...(args as ShaderUniformArgs["uint"]));
    } else if (type === "uivec2") {
      gl.uniform2ui(loc, ...(args as ShaderUniformArgs["uivec2"]));
    } else if (type === "uivec2v") {
      gl.uniform2uiv(loc, ...(args as ShaderUniformArgs["uivec2v"]));
    } else if (type === "uivec3") {
      gl.uniform3ui(loc, ...(args as ShaderUniformArgs["uivec3"]));
    } else if (type === "uivec3v") {
      gl.uniform3uiv(loc, ...(args as ShaderUniformArgs["uivec3v"]));
    } else if (type === "uivec4") {
      gl.uniform4ui(loc, ...(args as ShaderUniformArgs["uivec4"]));
    } else if (type === "uivec4v") {
      gl.uniform4uiv(loc, ...(args as ShaderUniformArgs["uivec4v"]));
    } else if (type === "mat2x2") {
      gl.uniformMatrix2fv(loc, ...(args as ShaderUniformArgs["mat2x2"]));
    } else if (type === "mat2x3") {
      gl.uniformMatrix2x3fv(loc, ...(args as ShaderUniformArgs["mat2x3"]));
    } else if (type === "mat2x4") {
      gl.uniformMatrix2x4fv(loc, ...(args as ShaderUniformArgs["mat2x4"]));
    } else if (type === "mat3x2") {
      gl.uniformMatrix3x2fv(loc, ...(args as ShaderUniformArgs["mat3x2"]));
    } else if (type === "mat3x3") {
      gl.uniformMatrix3fv(loc, ...(args as ShaderUniformArgs["mat3x3"]));
    } else if (type === "mat3x4") {
      gl.uniformMatrix3x4fv(loc, ...(args as ShaderUniformArgs["mat3x4"]));
    } else if (type === "mat4x2") {
      gl.uniformMatrix4x2fv(loc, ...(args as ShaderUniformArgs["mat4x2"]));
    } else if (type === "mat4x3") {
      gl.uniformMatrix4x3fv(loc, ...(args as ShaderUniformArgs["mat4x3"]));
    } else if (type === "mat4x4") {
      gl.uniformMatrix4fv(loc, ...(args as ShaderUniformArgs["mat4x4"]));
    }
  },
  draw(drawables) {
    const gl = ensureGlContext();

    gl.bindFramebuffer(gl.FRAMEBUFFER, screenBuffer);
    clearViewport(gl, resolutionViewport);
    gl.viewport(...resolutionViewport);

    if (drawables.length === 0 || !atlas) return;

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
          drawToBuffer(gl, lastAtlasTextureIndex, drawableCount);
          lastAtlasTextureIndex = atlasTextureIndex;
          drawableCount = 0;
        }

        const bufferIdx = drawableCount * INSTANCE_ATTRS;
        const u0 = (rect.x + drawable.crop[0]) / MAX_TEXTURE_SIZE;
        const v0 = (rect.y + drawable.crop[1]) / MAX_TEXTURE_SIZE;
        const u1 = (rect.x + drawable.crop[0] + (drawable.crop[2] || rect.w)) / MAX_TEXTURE_SIZE;
        const v1 = (rect.y + drawable.crop[1] + (drawable.crop[3] || rect.h)) / MAX_TEXTURE_SIZE;

        //noinspection PointlessArithmeticExpressionJS
        objectInstanceData[bufferIdx + 0] /* u0 */ = u0;
        objectInstanceData[bufferIdx + 1] /* v0 */ = v0;
        objectInstanceData[bufferIdx + 2] /* u1 */ = u1;
        objectInstanceData[bufferIdx + 3] /* v1 */ = v1;
        objectInstanceData[bufferIdx + 4] /* tx */ = drawable.pos[0];
        objectInstanceData[bufferIdx + 5] /* ty */ = drawable.pos[1];
        objectInstanceData[bufferIdx + 6] /* r  */ = drawable.rot;
        objectInstanceData[bufferIdx + 7] /* sx */ = drawable.size[0] * drawable.scale[0];
        objectInstanceData[bufferIdx + 8] /* sy */ = drawable.size[1] * drawable.scale[1];

        drawableCount++;
      }

      if (drawableCount > 0) {
        drawToBuffer(gl, lastAtlasTextureIndex, drawableCount);
      }
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    clearViewport(gl, screenViewport);
    gl.viewport(...screenViewport);

    drawToCanvas(gl);
  },
  dispose() {
    debug("disposing webgl backend");
    const gl = ensureGlContext();

    for (let i = 0; i < textureBuffers.length; i++) {
      const textureBuffer = textureBuffers[i];
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.deleteTexture(textureBuffer);
    }

    for (const shaderId in shaderPrograms) {
      gl.deleteProgram(shaderPrograms[shaderId]);
    }

    gl.deleteProgram(baseObjectShaderProgram);
    gl.deleteProgram(baseScreenShaderProgram);

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    debug("disposed webgl backend");
  },
};

/** @internal Asserts that the `WebGL2RenderingContext` object is not null */
function ensureGlContext() {
  if (!gl) throw new Error("unable to acquire canvas webgl context");
  return gl;
}

/** @internal Clears the viewport of the current frame buffer*/
function clearViewport(gl: WebGL2RenderingContext, viewport: Viewport) {
  gl.scissor(...viewport);
  gl.clearColor(...clearColor);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

/** @internal Executes an instanced draw call to the frame buffer */
function drawToBuffer(gl: WebGL2RenderingContext, atlasTextureIndex: number, instances: number) {
  gl.bindBuffer(gl.ARRAY_BUFFER, objectInstanceDataBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, objectInstanceData);

  gl.useProgram(objectShaderProgram);
  gl.uniformMatrix4fv(objectProjectionMatUniformLoc, false, projectionMatrix);
  gl.uniformMatrix4fv(objectViewMatUniformLoc, false, viewMatrix);
  gl.uniform1i(objectTextureUniformLoc, atlasTextureIndex);

  gl.bindVertexArray(objectVao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instances);
}

/** @internal Draws the framebuffer pixels to the canvas */
function drawToCanvas(gl: WebGL2RenderingContext) {
  gl.activeTexture(gl.TEXTURE0 + atlas!.images.length);
  gl.bindTexture(gl.TEXTURE_2D, screenTexture);

  gl.useProgram(screenShaderProgram);
  gl.uniform1i(screenTextureUniformLoc, atlas!.images.length);

  gl.bindVertexArray(screenVao);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

/** @internal Transforms a hex color string into an RGBA tuple ranging from 0 to 1 */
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

/** @internal Creates a shader program from vertex and fragment shaders source code */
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

/** @internal Creates a framebuffer, checking for creation errors */
function createFrameBuffer(gl: WebGL2RenderingContext) {
  const frameBuffer = gl.createFramebuffer();
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error(`frame buffer creation failed: ${status}`);
  }

  return frameBuffer;
}
