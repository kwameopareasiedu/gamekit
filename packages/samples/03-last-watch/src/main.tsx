import { init } from "gamekit-engine/core/app";
import { createMainMenuScene } from "@/scenes/main-menu/main-menu-scene.tsx";

export default async function () {
  await init({
    initialScene: createMainMenuScene(),
    //      createScene({
    //      id: "first-scene",
    //      assets: [{ src: "nebula.png", type: "image" }],
    //      entities: { ship },
    //      systems: [shipUpdater, backdropManager],
    //      ui: userInterface,
    //    }),
  });
}
