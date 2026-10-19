import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { ship, shipUpdater } from "@/objects/ship.ts";
import { userInterface } from "@/ui";
import { backdropManager } from "@/objects/backdrop.ts";

export default async function () {
  await init({
    initialScene: createScene({
      id: "first-scene",
      assets: [{ src: "nebula.png", type: "image" }],
      entities: { ship },
      systems: [shipUpdater, backdropManager],
      ui: userInterface,
    }),
  });
}
