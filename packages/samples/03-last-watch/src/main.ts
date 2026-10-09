import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import { KEY_SPACE, keyDown, keyHeld, keyReleased } from "gamekit-engine/core/input";
import { info } from "gamekit-engine/utils/helpers";

export default async function () {
  await init({
    initialScene: createScene({
      id: "first-scene",
      assets: [{ src: "sample.svg", type: "image" }],
      entities: {},
      systems: [
        createSystem({
          id: "first-system",
          update() {
            // Detects if the space bar has been pressed, held and released
            if (keyDown(KEY_SPACE)) info("Spacebar down");
            if (keyHeld(KEY_SPACE)) info("Spacebar held");
            if (keyReleased(KEY_SPACE)) info("Spacebar released");
          },
        }),
      ],
    }),
  });
}
