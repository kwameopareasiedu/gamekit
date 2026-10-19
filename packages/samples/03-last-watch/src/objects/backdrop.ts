import { createComponentFactory } from "gamekit-engine/core/component";
import { createEntity, getEntityComponent } from "gamekit-engine/core/entity";
import { addEntity } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import { sprite, transform } from "gamekit-engine/prefabs/component";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { ShipEvent } from "@/objects/ship.ts";

const TILE_SIZE = 1024;
const SPEED_MULTIPLIER = 150;

const marker = createComponentFactory("backdrop-marker", () => ({}));

function createBackdropEntity(x: number, y: number) {
  return createEntity("backdrop", [
    transform({ pos: [x, y] }),
    sprite({ src: "nebula.png", size: [TILE_SIZE, TILE_SIZE] }),
    marker(),
  ]);
}

export const backdropManager = createSystem({
  id: "backdrop-manager",
  componentFactories: [marker],
  createState() {
    return {
      speed: 0,
    };
  },
  start() {
    for (let x = -3; x < 3; x++) {
      for (let y = -1; y < 1; y++) {
        addEntity(createBackdropEntity(x * TILE_SIZE, y * TILE_SIZE));
      }
    }
  },
  update({ state, entities }) {
    const dt = getTimeDelta();

    for (const backdrop of entities) {
      const tx = getEntityComponent(backdrop, transform)!;

      tx.pos[0] -= state.speed * SPEED_MULTIPLIER * dt;

      if (tx.pos[0] < -3 * TILE_SIZE) {
        tx.pos[0] += 6 * TILE_SIZE;
      }
    }
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.speed = data.thrusters.velocity;
    },
  },
});
