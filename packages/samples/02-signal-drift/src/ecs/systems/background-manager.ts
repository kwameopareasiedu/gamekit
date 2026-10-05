import { createSystem } from "gamekit-engine/core/system";
import { createEntity } from "gamekit-engine/core/entity";
import { getCamera } from "gamekit-engine/core/camera";
import { sprite, transform } from "gamekit-engine/prefabs/component";
import { addEntity } from "gamekit-engine/core/scene";
import { createComponentFactory } from "gamekit-engine/core/component";

const TILE_SIZE = 2048;
const COVERAGE_SIZE = 2;

const bgTileMarker = createComponentFactory("bg-tile-marker", () => ({}), {
  requires: [sprite, transform],
});

export const backgroundManager = createSystem({
  id: "background-manager",
  componentFactories: [bgTileMarker],
  createState() {
    return {
      cellsReached: new Set<string>(),
    };
  },
  update({ state }) {
    const cam = getCamera();
    const x = Math.round(cam.pos[0] / TILE_SIZE);
    const y = Math.round(cam.pos[1] / TILE_SIZE);

    for (let i = x - COVERAGE_SIZE; i <= x + COVERAGE_SIZE; i++) {
      for (let j = y - COVERAGE_SIZE; j <= y + COVERAGE_SIZE; j++) {
        const centerCellNeighbor = encodePosition(i, j);

        if (!state.cellsReached.has(centerCellNeighbor)) {
          state.cellsReached.add(centerCellNeighbor);
          addEntity(createBackgroundTile(i * TILE_SIZE, j * TILE_SIZE));
        }
      }
    }
  },
});

function encodePosition(x: number, y: number) {
  const signX = x === 0 ? "Z" : x > 0 ? "P" : "N";
  const signY = y === 0 ? "Z" : y > 0 ? "P" : "N";
  return `${signX}-${Math.abs(x)}:${signY}-${Math.abs(y)}`;
}

function createBackgroundTile(x: number, y: number) {
  return createEntity("background-tile", [
    transform({ pos: [x, y] }),
    sprite({ src: "nebula.png", size: [TILE_SIZE, TILE_SIZE] }),
    bgTileMarker(),
  ]);
}
