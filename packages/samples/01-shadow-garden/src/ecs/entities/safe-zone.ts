import { createEntity } from "gamekit-engine/core/entity";
import { sprite, transform } from "gamekit-engine/prefabs/component";
import { safeZoneMarker } from "@/ecs/components/safe-zone-marker.ts";

export const safeZone = () => {
  return createEntity("safe-zone", [
    transform({ pos: [100, 200] }),
    sprite({ src: "prop-tile.png", size: [96, 96], crop: [448, 0, 64, 64] }),
    safeZoneMarker({ radius: 100 }),
  ]);
};
