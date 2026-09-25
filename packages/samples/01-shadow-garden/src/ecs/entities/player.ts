import { createEntity } from "gamekit-engine/core/entity";
import { sprite, transform } from "gamekit-engine/prefabs/component";
import { health } from "@/ecs/components/health.ts";
import { playerMarker } from "@/ecs/components/player-marker.ts";

export const player = (args: { speed: number }) => {
  return createEntity("player", [
    playerMarker(args),
    transform(),
    sprite({ src: "player.png", size: [32, 32], layer: 2 }),
    health({ val: 100 }),
  ]);
};
