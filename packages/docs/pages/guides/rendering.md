# Rendering

Rendering in GameKit is simply attaching one or more `$sprite` component instances to an entity. The
built-in `$spriteRenderer` system handles the rest.

While this is sufficient for most needs, this guide explores additional capabilities the engine
provides.

## Background Color

You can change the default background color using the `setClearColor` function.

```typescript
import { setClearColor } from "gamekit-engine/core/renderer";

setClearColor("#ff0000"); // Red background at full opacity
setClearColor("#00ff0080"); // Green background at half opacity
```

## Object Shaders

## Screen Shaders

Screen shaders allow for postprocessing on a finished frame.

### Loading a Screen Shader

Load a screen fragment shader using the `loadScreenShader` function as shown below:

```typescript
import { loadScreenShader } from "gamekit-engine/core/renderer";

const vignetteScreenShader = `#version 300 es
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

loadScreenShader("vignette", vignetteScreenShader);
```

In the above example, we've done the following:

1. Written a fragment shader which applies a vignette effect on the frame texture
2. Loaded the shader with an id of "vignette"

### Activating a Screen Shader

Activate a screen shader using the `setScreenShader` function as shown below:

```ts
import { setScreenShader } from "gamekit-engine/core/renderer";

setScreenShader("vignette"); // Activates the vignette shader
setScreenShader(null); // Deactivate custom screen shader
```

> NB: Only one screen shader is active at a time.

<div style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
<img src="/assets/images/screen-shader-default.png" alt="No screen shader" style="width: 50%">
<img src="/assets/images/screen-shader-vignette.png" alt="Vignette screen shader" style="width: 50%">
</div>

### Configuring Screen Shaders

In GLSL, the `uniform` keyword allows you to pass values to your shader.

As an example, in our earlier vignette shader, there is an additional float uniform called `alpha`,
which controls the strength of the mask.

To set the value of a shader uniform, use the `setScreenShaderUniform` function as show below:

```typescript
import { setScreenShaderUniform } from "gamekit-engine/core/renderer";

setScreenShaderUniform("alpha", "float", 1.0);
setScreenShaderUniform("vec2param", "vec2", 1.0, 2.0);
setScreenShaderUniform("vec2vparam", "vec2v", new Float32Array([1, 2, 3, 4]));
...
```

> Activate your screen shader before configuring a uniform value.

### Creating a Custom Screen Shader

Below is the base code of a custom screen shader in GameKit. Customize it according to your
postprocessing needs.

```glsl
#version 300 es
precision highp float;

in vec2 f_uv; // Texture coordinates of the current fragment (Required)

out vec4 color; // Output color of the current fragment (Required)

uniform sampler2D u_tex; // Reference to texture unit data (Required)

void main() {
  color = texture(u_tex, f_uv);
}
```

> Learning how to write custom WebGL shaders is beyond the scope of this guide.

## Next Steps

In the next guide, we'll explore [user interfaces](user-interface.md) in more detail.
