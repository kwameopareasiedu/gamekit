import { createComponentFactory } from "gamekit-engine/core/component";
import { createEntity } from "gamekit-engine/core/entity";
import { sprite, transform } from "gamekit-engine/prefabs/component";

export const playerMarker = createComponentFactory("player-marker", () => ({}), {
  requires: [transform, sprite],
});

export const player = createEntity("player", [
  transform(),
  sprite({ src: "frigate.png", size: [64, 64], layer: 2 }),
  playerMarker(),
]);

