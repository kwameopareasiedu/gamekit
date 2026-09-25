import { createEntity } from "gamekit-engine/core/entity";
import { sprite, transform } from "gamekit-engine/prefabs/component";

import { enemyMarker } from "@/ecs/components/enemy-marker.ts";

export const enemy = (init?: { pos: [number, number] }) => {
  return createEntity("enemy", [
    enemyMarker(),
    transform({ pos: init?.pos ?? [0, 0] }),
    sprite({ src: "zombie.png", size: [28, 28], layer: 1 }),
  ]);
};
