import { health } from "@/ecs/components/health.ts";
import { createComponentFactory } from "gamekit-engine/core/component";
import { sprite, transform } from "gamekit-engine/prefabs/component";

export const playerMarker = createComponentFactory(
  "player-marker",
  (args: { speed: number }) => ({ speed: args.speed }),
  { requires: [transform, sprite, health] },
);
