import { createSystem } from "gamekit-engine/core/system";
import { enemyMarker } from "@/ecs/components/enemy-marker.ts";
import { Bounds } from "gamekit-engine/types/shared";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { boundsIntersect } from "gamekit-engine/utils/math";
import { emitEvent } from "gamekit-engine/core/scene";

export const collisionDetector = createSystem({
  id: "collision-detector",
  componentFactories: [enemyMarker],
  updateIntervalMs: 1000,
  createState() {
    return {
      playerPos: [0, 0] as const,
      playerSize: [32, 32] as const,
      enemySize: [28, 28] as const,
    };
  },
  update({ state, entities }) {
    const { playerPos, playerSize, enemySize } = state;
    const playerBounds: Bounds = [
      playerPos[0] - 0.5 * playerSize[0],
      playerPos[1] - 0.5 * playerSize[1],
      ...playerSize,
    ];

    for (const enemy of entities) {
      const { pos } = getEntityComponent(enemy, transform)!;

      const enemyBounds: Bounds = [
        pos[0] - 0.5 * enemySize[0],
        pos[1] - 0.5 * enemySize[1],
        ...enemySize,
      ];

      if (boundsIntersect(playerBounds, enemyBounds)) {
        emitEvent("deduct-player-health", 2);
      }
    }
  },
  react({ state, events }) {
    const playerPosEvt = events["player-pos"]?.[0];
    if (playerPosEvt) state.playerPos = playerPosEvt?.data ?? null;
  },
});
