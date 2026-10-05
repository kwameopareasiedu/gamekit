import { createSystem } from "gamekit-engine/core/system";
import { safeZoneMarker } from "@/ecs/components/safe-zone-marker.ts";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { emitEvent } from "gamekit-engine/core/scene";
import { randFloat, vectorDistance } from "gamekit-engine/utils/math";
import { getResolution } from "gamekit-engine/core/app";
import { Vector2 } from "gamekit-engine/types/shared";

export const safeZoneTeleporter = createSystem({
  id: "safe-zone-teleporter",
  componentFactories: [safeZoneMarker],
  updateIntervalMs: 1000,
  createState() {
    return { playerPos: [0, 0] as const };
  },
  update({ state, entities }) {
    const { pos } = getEntityComponent(entities[0], transform)!;
    const { radius } = getEntityComponent(entities[0], safeZoneMarker)!;
    const res = getResolution();
    const { playerPos } = state;

    const dist = vectorDistance(pos, playerPos as Vector2);

    if (dist < radius) {
      emitEvent("restore-player-health", null);
      emitEvent("destroy-enemies", { origin: [...pos], radius });
      pos[0] = randFloat(-res[0] / 2, res[0] / 2);
      pos[1] = randFloat(-res[1] / 2, res[1] / 2);
    }
  },
  react({ state, events }) {
    const playerPosEvt = events["player-pos"]?.[0];
    if (playerPosEvt) state.playerPos = playerPosEvt?.data ?? null;
  },
});
