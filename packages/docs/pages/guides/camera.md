# Camera

The **camera** controls which part of the scene is visible and how closely it is viewed.

The API exposes the following functions:

| Function             | Description                                           |
|----------------------|-------------------------------------------------------|
| `focusCamera`        | Moves the camera center to the given (x,y) position   |
| `zoomCamera`         | Sets the camera zoom level                            |
| `rotateCamera`       | Sets the clockwise camera rotation (in radian)        |
| `getCamera`          | Returns the camera object                             |
| `screenPointToWorld` | Computes the world position of a `webgl` screen point |

## Usage

```typescript
import { focusCamera, getCamera, rotateCamera, zoomCamera } from "gamekit-engine/core/camera";
import { degToRad } from "gamekit-engine/utils/math";

focusCamera(10, 20); // Move camera center to (10, 20)
zoomCamera(2); // Set camera zoom to 2x
rotateCamera(degToRad(30)); // Rotates the camera clockwise by 30°. This rotates the view counterclockwise by 30°
getCamera(); // { pos: [10, 20], rot: 0.523599, zoom: 2 }
```

## Screen Point To World

Suppose you have the following scenarios:

<img src="/assets/images/screen-point-to-world-1.png" style="width:49%">
<img src="/assets/images/screen-point-to-world-2.png" style="width:49%">

- **Scenario 1**: Box: (0, 0). Camera center: (0, 0)
- **Scenario 2**: Box: (0, 0). Camera center: (100, 0)

The center screen point in both scenarios (in [`webgl` mode](./input.md#mouse-position)) corresponds
to (0, 0).

In scenario 1, clicking on the box returns a screen position of (0, 0) which actually matches the
position of the box in the world.

In scenario 2, the camera center moved right to (100, 0) and even though the box never changed
position, clicking on it will return a screen position of (-100, 0), which no longer corresponds
with its world position of (0, 0).

Use the `screenPointToWorld` function to compute the world position of a `webgl` screen point,
factoring in the camera's position, rotation and zoom.

```typescript
import { getMousePosition } from "gamekit-engine/core/input";
import { screenPointToWorld } from "gamekit-engine/core/camera";

const webglScreenPosition = getMousePosition("webgl");
// Mouse position should always be in webgl mode for screenPointToWorld to work correctly
const worldPosition = screenPointToWorld(webglScreenPosition);
console.log(worldPosition);
```

## World Point To Screen

Use `worldPointToScreen` to compute the `webgl` screen point of a world position. This is the
inverse operation of `screenPointToWorld`.

```typescript
import { worldToScreenPoint } from "gamekit-engine/core/camera";

console.log(worldToScreenPoint(/* Some world position */));
```

## Next Steps

In the next guide, we'll explore GameKit's [`rendering`](rendering.md) system.
