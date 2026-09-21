# Camera

The **camera** controls which part of the scene is visible and how closely it is viewed.

GameKit exposes a single scene camera that updates the view transformation used by the rendering
backend.

## Positioning

Use `lookAt(x, y)` to position the camera over a point in the scene:

```typescript
import { lookAt } from "gamekit-engine/core/camera";

lookAt(playerX, playerY);
```

This can be used to move the view around the world or follow an entity.

## Zooming

Use `zoom(z)` to control the camera's zoom level:

```typescript
import { zoom } from "gamekit-engine/core/camera";

zoom(2);
```

Increasing or decreasing the zoom changes how much of the scene is visible without modifying entity
transforms.

## Rendering

Camera changes affect rendering only. Entity positions and other world-space data remain unchanged.

Internally, the camera updates the view matrix used by the rendering backend, which transforms
world-space coordinates into the visible scene.

## Next Steps

In the next guide, we'll take a look at [`post-processing shaders`](./shaders.md) which allow you to
apply full-screen post-processing to your game.
