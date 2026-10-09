import { createSystem } from "gamekit-engine/core/system";
import { playerMarker } from "@/ecs/components/player-marker.ts";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { health } from "@/ecs/components/health.ts";
import { clamp } from "gamekit-engine/utils/math";
import { setShaderUniform } from "gamekit-engine/core/renderer";

export const playerHealthUpdater = createSystem({
  id: "player-health-updater",
  componentFactories: [playerMarker],
  react: {
    "deduct-player-health": ({ data, entities }) => {
      const player = entities[0];
      const playerHealth = getEntityComponent(player, health)!;
      playerHealth.val -= data as number;
      setShaderUniform("alpha", "float", clamp(5 * 0.01 * playerHealth.val, 0.1, 5));
    },
    "restore-player-health": ({ entities }) => {
      const player = entities[0];
      const playerHealth = getEntityComponent(player, health)!;
      playerHealth.val = 100;
      setShaderUniform("alpha", "float", clamp(5 * 0.01 * playerHealth.val, 0.1, 5));
    },
  },
});
