import { createEntity } from "gamekit-engine/core/entity";
import { sprite, transform } from "gamekit-engine/prefabs/component";

export const groundTile = (args: {
  pos: [number, number];
  crop: [number, number, number, number];
}) => {
  return createEntity("ground-tile", [
    transform({ pos: args.pos }),
    sprite({ src: "grass-tile-set.png", size: [256, 256], crop: args.crop }),
  ]);
};
