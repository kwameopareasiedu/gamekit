# Input

GameKit's input system enables you to check the action states of keyboard keys and mouse buttons.

The API exposes the following functions:

| Function           | Description                                         |
|--------------------|-----------------------------------------------------|
| `keyDown`          | Checks if a keyboard key has just been pressed      |
| `keyHeld`          | Checks if a keyboard key is being held down         |
| `keyReleased`      | Checks if a keyboard key has just been released     |
| `buttonDown`       | Checks if a mouse button has just been pressed      |
| `buttonHeld`       | Checks if a mouse button is being held down         |
| `buttonReleased`   | Checks if a mouse button has just been released     |
| `getMousePosition` | Returns the mouse position relative to the viewport |
| `mouseMoved`       | Checks if the mouse has just been moved             |

The API also exposes constants for each keyboard and mouse button with the respective prefixes,
`KEY_` and `BUTTON_`. For example: `KEY_A`, `KEY_ENTER` and `BUTTON_LMB`.

## Usage

```typescript
import {
  BUTTON_LMB,
  buttonDown,
  buttonHeld,
  buttonReleased,
  KEY_A,
  keyDown,
  keyHeld,
  keyReleased,
} from "gamekit-engine/core/input";

const keyAJustPressed = keyDown(KEY_A); // Returns true in current frame when key A was pressed, false in subsequent frames
const keyABeingHeldDown = keyHeld(KEY_A); // Returns true in every frame key A is held down
const keyAJustReleased = keyReleased(KEY_A); // Returns true in current frame when key A was released, false in subsequent frames

const leftMouseButtonJustPressed = buttonDown(BUTTON_LMB); // Returns true in current frame when left mouse button was pressed, false in subsequent frames
const leftMouseButtonBeingHeldDown = buttonHeld(BUTTON_LMB); // Returns true in every frame left mouse button is held down
const leftMouseButtonJustReleased = buttonReleased(BUTTON_LMB); // Returns true in current frame when left mouse button was released, false in subsequent frames
```

## Mouse Position

Use the `getMousePosition` function to get the current position of the mouse cursor, relative to the
viewport. Set the mode to either `viewport` or `webgl` depending on the coordinate system you need.

<img src="/assets/images/viewport-coordinates.png" style="width:49%">
<img src="/assets/images/webgl-coordinates.png" style="width:49%">

```ts
import { getMousePosition } from "gamekit-engine/core/input";

getMousePosition("viewport"); // Returns mouse position in viewport mode
getMousePosition("viewport_norm"); // Returns mouse position in viewport mode, normalized to a 0-1 range

getMousePosition("webgl"); // Returns mouse position in webgl mode
getMousePosition("webgl_norm"); // Returns mouse position in webgl mode, normalized to a 0-1 range
```

## Next Steps

In the next guide, we'll explore GameKit's [camera](camera.md) system.
