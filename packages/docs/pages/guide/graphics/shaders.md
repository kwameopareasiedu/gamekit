# Shaders & Post-Processing

GameKit supports screen-space **fragment shaders** for applying post-processing effects to the
completed frame.

Your scene is first rendered to an offscreen frame buffer. This frame buffer is then processed using
the active screen shader before being drawn to the canvas.

This allows effects such as color grading, grayscale, distortion, CRT effects, or other full-screen
processing without modifying individual sprites.

## Loading a Shader

You can load one or more screen shaders using `loadShader(id, fragSrc)`. This compiles and register
your screen fragment shader but does not active it yet.

```ts
import { loadShader } from "gamekit-engine/core/renderer";

...

const vignetteShader = `#version 300 es
precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;
uniform float alpha;

float inner_radius = 0.0;
float outer_radius = 0.6;

void main() {
  float x = abs(f_uv.x - 0.5) * 1.0;
  float y = abs(f_uv.y - 0.5) * 1.0;
  float q = (1.0 - sqrt(x * x + y * y) / outer_radius) / (1.0 - inner_radius);
  color = texture(u_tex, f_uv) * vec4(1, 1, 1, q * alpha);
}`;

...

loadShader("vignette", vignetteShader);
```

The `id` identifies the compiled shader for later use.

## Activating a Shader

Use `activateShader(id)` to activate a previously loaded shader. The activated shader is then used
to process the screen frame buffer to apply its custom post-processing on it.

To deactivate all shaders (which removes all post-processing), use `activateShader(null)`.

> Only one screen shader is active at a time.

```ts
import { activateShader } from "gamekit-engine/core/renderer";

...

activateShader("vignette");
activateShader(null); // <- Deactivates the active shader
```

<div style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
<img src="/assets/images/screen-shader-default.png" alt="No screen shader" style="width: 50%">
<img src="/assets/images/screen-shader-vignette.png" alt="Vignette screen shader" style="width: 50%">
</div>

## Shader Structure

A basic screen fragment shader has the following structure:

```c
#version 300 es

precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;

void main() {
  color = texture(u_tex, f_uv);
}
```

### Parameters

| Parameter | Description                                                         | Type                                                       | Required |
|-----------|---------------------------------------------------------------------|------------------------------------------------------------|----------|
| `f_uv`    | The fragment texture coordinate (_received from the webgl backend_) | `in vec2`                                                  | Yes      |
| `u_tex`   | The frame buffer texture (_received from the webgl backend_)        | <code style="white-space:nowrap;">uniform sampler2D</code> | Yes      |
| `color`   | The final color of the fragment                                     | `out vec4`                                                 | Yes      |

## Setting Shader Uniforms

In GLSL, which is the shader language GameKit uses, the `uniform` keyword allows you to pass
values to your shader. In our earlier vignette shader, there is an additional float uniform called
`alpha`, which controls the strength of the mask.

To set the value of a shader uniform, use the `setShaderUniform(name, type, ...args)` function.

> Be sure to activate your desired shader before attempting to set a uniform value.

```typescript
import { setShaderUniform } from "gamekit-engine/core/renderer";

...

setShaderUniform("alpha", "float", 1.0);
setShaderUniform("vec2param", "vec2", 1.0, 2.0);
setShaderUniform("vec2vparam", "vec2v", new Float32Array([1, 2, 3, 4]));
...
```

As stated previously, `setShaderUniform` accepts the following arguments:

- `name` - The name of your shader uniform variable

- `type` - The data type of your shader uniform variable. This can be one of (`float`, `vec2`,
  `vec2v`, `vec3`, `vec3v`, `vec4`, `vec4v`, `int`, `ivec2`, `ivec2v`, `ivec3`, `ivec3v`, `ivec4`,
  `ivec4v`, `uint`, `uivec2`, `uivec2v`, `uivec3`, `uivec3v`, `uivec4`, `uivec4v`, `bool`, `bvec2`,
  `bvec2v`, `bvec3`, `bvec3v`, `bvec4`, `bvec4v`, `sampler`, `mat2x2`, `mat2x3`, `mat2x4`, `mat3x2`,
  `mat3x3`, `mat3x4`, `mat4x2`, `mat4x3`, `mat4x4`)

- `...args` - The remaining args required based on the value of `type`. Your IDE's intellisense will
  outline them

