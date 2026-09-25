import { createComponentFactory } from "gamekit-engine/core/component";
import { sprite, transform } from "gamekit-engine/prefabs/component";

export const safeZoneMarker = createComponentFactory(
  "safe-zone-marker",
  (args: { radius: number }) => ({ radius: args.radius }),
  { requires: [transform, sprite] },
);
