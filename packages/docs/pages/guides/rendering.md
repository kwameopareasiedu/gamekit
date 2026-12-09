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

Object shaders apply visual effects to individual sprite images.

### Creating an Object Shader

Create an object fragment shader using the `createObjectShader` function as shown below:

```typescript
import { createObjectShader } from "gamekit-engine/core/renderer";

const displacementFragmentSource = `#version 300 es
precision highp float;

in vec2 f_uv;
in float f_opacity;

out vec4 color;

uniform sampler2D u_tex;
uniform vec2 displacement;

void main() {
  color = texture(u_texture, v_uv + u_displacement);
}`;

const displacementShader = loadObjectShader(displacementFragmentSource, { displacement: "vec2" });
```

In the above example, we've done the following:

[//]: # (@formatter:off)

1. Written a fragment shader source which applies a displacement effect on the sprite texture
2. Created a shader with the fragment source and declared its uniforms:
    - "displacement" of type `vec2`

[//]: # (@formatter:on)

> `u_tex` is a required uniform in custom fragment shaders, so you don't declare it in your shader
> uniforms.

### Using Object Shaders

Object shaders can be assigned to `$sprite` and `$animatedSprite` components as shown below:

```tsx
import { $sprite, $animatedSprite } from "gamekit-engine/core/prefabs";
import { createObjectShader } from "gamekit-engine/core/renderer";

const displacementShader = loadObjectShader(...);

const sprite = $sprite({
  src: "path/to/image/asset",
  // ...
  shader: displacementShader
});

const animatedSprite = $animatedSprite({
  src: "path/to/image/asset",
  size: [64, 64],
  cell: [32, 32],
  durationMs: 1500,
  // ...
  shader: displacementShader
});
```

## Screen Shaders

Screen shaders apply postprocessing effects on a rendered frame.

### Creating a Screen Shader

Create a screen fragment shader using the `createScreenShader` function as shown below:

```typescript
import { createScreenShader } from "gamekit-engine/core/renderer";

const vignetteFragmentSource = `#version 300 es
precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;
uniform vec2 radius;
uniform float alpha;

void main() {
  float x = abs(f_uv.x - 0.5) * 1.0;
  float y = abs(f_uv.y - 0.5) * 1.0;
  float q = (1.0 - sqrt(x * x + y * y) / radius.y) / (1.0 - radius.x);
  color = texture(u_tex, f_uv) * vec4(1, 1, 1, q * alpha);
}`;

const vignetteShader = loadScreenShader(vignetteFragmentSource, { alpha: "float", radius: "vec2" });
```

In the above example, we've done the following:

[//]: # (@formatter:off)

1. Written a fragment shader source which applies a vignette effect on the frame texture
2. Created a shader with the fragment source and declared its uniforms:
    - "alpha" of type `float`
    - "radius" of type `vec2`

[//]: # (@formatter:on)

> `u_tex` is a required uniform in custom fragment shaders, so you don't declare it in your shader
> uniforms.~~

### Activating a Screen Shader

Activate a screen shader using the `setScreenShader` function as shown below:

```ts
import { createScreenShader, setScreenShader } from "gamekit-engine/core/renderer";

const vignetteShader = createScreenShader(...);

setScreenShader(vignetteShader); // Activates the vignette shader
setScreenShader(null); // Restores the default screen shader
```

> Note that only one screen shader is active at a time.

<div style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
<img src="/assets/images/screen-shader-default.png" alt="No screen shader" style="width: 50%">
<img src="/assets/images/screen-shader-vignette.png" alt="Vignette screen shader" style="width: 50%">
</div>

## Configuring Shaders

In GLSL, the `uniform` keyword allows you to pass values to your shader.

As an example, our earlier [vignette shader](#creating-a-screen-shader) declared two uniforms,
`alpha` and `radius`, which controls the strength and radius of the vignette effect respectively.

To set the value of a shader uniform, use the `setShaderUniform` function as show below:

```typescript
import { createScreenShader, setShaderUniform } from "gamekit-engine/core/renderer";

const vignetteShader = createScreenShader(...);

setShaderUniform(vignetteShader, "alpha", 1.0);
setShaderUniform(vignetteShader, "radius", 1.0, 2.0);
...
```

> Activate your screen shader before configuring a uniform value.

## Writing Custom Shaders

Below is the base fragment source code of a custom shader in GameKit. Customize it according
to your shader needs.

```glsl
#version 300 es
precision highp float;

in float opacity;           // Opacity of the object (Required for object shaders)

in vec2 f_uv;               // Texture coordinates of the current fragment (Required)
out vec4 color;             // Output color of the current fragment (Required)
uniform sampler2D u_tex;    // Reference to texture unit data (Required)

void main() {
  /* Implement your custom shader here and assign the final fragment color */
  color = texture(u_tex, f_uv);
}
```

> Learning how to write custom WebGL shaders is beyond the scope of this guide.

## Next Steps

In the next guide, we'll explore [user interfaces](user-interface.md) in more detail.
