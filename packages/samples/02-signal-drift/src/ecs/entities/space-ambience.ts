import { createEntity } from "gamekit-engine/core/entity";
import { audioSource, transform } from "gamekit-engine/prefabs/component";

export const spaceAmbience = createEntity("space-ambience", [
  transform(),
  audioSource({
    src: "space-ambience.mp3",
    loop: true,
    autoPlay: true,
    effects: [
      { id: "vol", type: "gain", gain: 0.3 },
      { id: "lp", type: "lowpass", cutoff: 5000 },
    ],
  }),
]);
