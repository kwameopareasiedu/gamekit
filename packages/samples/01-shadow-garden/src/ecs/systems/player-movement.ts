import { createSystem } from "gamekit-engine/core/system";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { emitEvent } from "gamekit-engine/core/scene";
import { KEY_A, KEY_D, KEY_S, KEY_W, keyHeld } from "gamekit-engine/core/input";
import { playerMarker } from "@/ecs/components/player-marker.ts";

export const playerMovement = createSystem({
  id: "player-movement",
  componentFactories: [playerMarker],
  update({ entities }) {
    const up = keyHeld(KEY_W);
    const right = keyHeld(KEY_D);
    const down = keyHeld(KEY_S);
    const left = keyHeld(KEY_A);
    const dt = getTimeDelta();

    for (const player of entities) {
      const tx = getEntityComponent(player, transform)!;
      const mkr = getEntityComponent(player, playerMarker)!;

      if (up) tx.pos[1] += mkr.speed * dt;
      if (right) tx.pos[0] += mkr.speed * dt;
      if (down) tx.pos[1] -= mkr.speed * dt;
      if (left) tx.pos[0] -= mkr.speed * dt;

      if (up || right || down || left) {
        emitEvent("player-pos", tx.pos);
      }
    }
  },
});
