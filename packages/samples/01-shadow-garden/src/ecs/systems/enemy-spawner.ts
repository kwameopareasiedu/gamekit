import { createSystem } from "gamekit-engine/core/system";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { addEntity } from "gamekit-engine/core/scene";
import { randInt } from "gamekit-engine/utils/math";
import { enemy } from "@/ecs/entities/enemy.ts";

export const enemySpawner = createSystem({
  id: "enemy-spawner",
  createState() {
    return {
      count: 10,
      secondsNextSpawn: 2,
    };
  },
  update({ state }) {
    if (state.count <= 0) return;

    if (state.secondsNextSpawn <= 0) {
      addEntity(
        enemy({
          pos: [randInt(-300, 300), randInt(-200, 200)],
        }),
      );

      state.secondsNextSpawn = 3;
      state.count--;
    } else {
      state.secondsNextSpawn -= getTimeDelta();
    }
  },
});
