import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { ship, shipUpdater } from "@/objects/ship.ts";
import { userInterface } from "@/objects/ui.tsx";

export default async function () {
  await init({
    initialScene: createScene({
      id: "first-scene",
      //      assets: [{ src: "sample.svg", type: "image" }],
      entities: { ship },
      systems: [shipUpdater],
      ui: userInterface,
    }),
  });
}
