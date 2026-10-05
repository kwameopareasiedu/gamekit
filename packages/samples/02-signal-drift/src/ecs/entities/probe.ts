import { createEntity } from "gamekit-engine/core/entity";
import { audioSource, sprite, transform } from "gamekit-engine/prefabs/component";

export function createProbe(args: { pos: [number, number]; audio: "distress" | "info" }) {
  return createEntity("probe", [
    transform({ pos: args.pos }),
    sprite({ src: "diamond.png", size: [24, 24], layer: 1 }),
    audioSource({
      src: args.audio === "distress" ? "probe01.mp3" : args.audio === "info" ? "probe00.mp3" : "",
      loop: true,
      autoPlay: true,
      spatial: {
        minDistance: 10,
        maxDistance: 2000,
        falloff: "log",
      },
    }),
  ]);
}
