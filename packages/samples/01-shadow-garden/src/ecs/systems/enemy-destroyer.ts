import { createSystem } from "gamekit-engine/core/system";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { removeEntity } from "gamekit-engine/core/scene";
import { vectorDistance } from "gamekit-engine/utils/math";
import { enemyMarker } from "@/ecs/components/enemy-marker.ts";

export const enemyDestroyer = createSystem({
  id: "enemy-destroyer",
  componentFactories: [enemyMarker],
  react({ events, entities }) {
    if (events["destroy-enemies"]) {
      for (const ev of events["destroy-enemies"]) {
        const { origin, radius } = ev.data;

        for (const enemy of entities) {
          const { pos } = getEntityComponent(enemy, transform)!;
          const dist = vectorDistance(origin, pos);

          if (dist < radius) {
            removeEntity(enemy);
          }
        }
      }
    }
  },
});
