import { createSystem } from "gamekit-engine/core/system";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { isPracticallyZero } from "gamekit-engine/utils/math";
import { enemyMarker } from "@/ecs/components/enemy-marker.ts";

export const enemyPlayerTracking = createSystem({
  id: "enemy-player-tracking",
  componentFactories: [enemyMarker],
  createState() {
    return { playerPos: [0, 0] };
  },
  update({ state, entities }) {
    if (!state.playerPos) return;

    const dt = getTimeDelta();

    for (const enemy of entities) {
      const { pos } = getEntityComponent(enemy, transform)!;
      const { offset, speed } = getEntityComponent(enemy, enemyMarker)!;

      if (!isPracticallyZero(pos[0] - state.playerPos[0])) {
        const dir = Math.sign(pos[0] - (state.playerPos[0] + offset[0]));
        pos[0] -= dir * speed * dt;
      }

      if (!isPracticallyZero(pos[1] - state.playerPos[1])) {
        const dir = Math.sign(pos[1] - (state.playerPos[1] + offset[1]));
        pos[1] -= dir * speed * dt;
      }
    }
  },
  react({ state, events }) {
    const playerPosEvt = events["player-pos"]?.[0];
    if (playerPosEvt) state.playerPos = playerPosEvt?.data ?? null;
  },
});
