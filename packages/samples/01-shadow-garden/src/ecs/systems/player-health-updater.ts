import { createSystem } from "gamekit-engine/core/system";
import { playerMarker } from "@/ecs/components/player-marker.ts";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { health } from "@/ecs/components/health.ts";
import { clamp } from "gamekit-engine/utils/math";
import { setShaderUniform } from "gamekit-engine/core/renderer";

export const playerHealthUpdater = createSystem({
  id: "player-health-updater",
  componentFactories: [playerMarker],
  react({ events, entities }) {
    const player = entities[0];
    const restorePlayerPosEvts = events["restore-player-health"];
    const deductPlayerPosEvts = events["deduct-player-health"];
    const playerHealth = getEntityComponent(player, health)!;
    let healthValue = playerHealth.val;

    if (deductPlayerPosEvts && deductPlayerPosEvts.length > 0) {
      healthValue -= deductPlayerPosEvts.reduce((amount, evt) => {
        return (amount + evt.data) as number;
      }, 0);
    }

    if (restorePlayerPosEvts && restorePlayerPosEvts.length > 0) {
      healthValue = 100;
    }

    playerHealth.val = clamp(healthValue, 0, 100);

    setShaderUniform("alpha", "float", clamp(5 * 0.01 * playerHealth.val, 0.1, 5));
  },
});
