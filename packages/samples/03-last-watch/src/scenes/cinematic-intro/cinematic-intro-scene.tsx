import { createScene } from "gamekit-engine/core/scene";
import { createUI } from "gamekit-engine/core/ui";

export function createCinematicIntroScene() {
  return createScene({
    id: "cinematic-intro",
    assets: [{ src: "main-menu-backdrop.png", type: "image" }],
    entities: {},
    systems: [],
    ui: createUI({
      get() {
        return (
          <div class="animate-[fade-in_2s_ease-in_forwards] grid place-items-center text-white">
            <p>Hello World</p>
          </div>
        );
      },
    }),
  });
}
