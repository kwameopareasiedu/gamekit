import { createComponentFactory } from "gamekit-engine/core/component";
import { sprite, transform } from "gamekit-engine/prefabs/component";
import { randFloat } from "gamekit-engine/utils/math";

export const enemyMarker = createComponentFactory(
  "enemy-marker",
  () => {
    const offsetVal = 25;

    return {
      offset: [randFloat(-offsetVal, offsetVal), randFloat(-offsetVal, offsetVal)] as const,
      speed: randFloat(50, 100),
    };
  },
  { requires: [transform, sprite] },
);
