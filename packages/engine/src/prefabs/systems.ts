import { createSystem } from "@/core/system";
import { drawImage } from "@/rendering/renderer";
import { getAsset } from "@/core/assets";
import { getEntityComponent } from "@/core/entity";
import { sprite, transform } from "@/prefabs/component-factories";

/** A system responsible for rendering sprite components in entities */
export const spriteRenderer = createSystem({
  id: "sprite-renderer",
  componentFactories: [sprite, transform],
  render: (_, entities) => {
    for (const entity of entities) {
      const { path, size, layer, flip, crop } = getEntityComponent(entity, sprite);
      const { pos, rot, scale } = getEntityComponent(entity, transform);
      const img = getAsset<HTMLImageElement>(path);

      drawImage(img, pos, rot, scale, size, layer, flip, crop);
    }
  },
});
