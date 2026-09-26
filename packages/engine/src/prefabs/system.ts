import { createSystem } from "@/core/system";
import { drawImage } from "@/core/renderer";
import { getImageAsset } from "@/core/assets";
import { getEntityComponent } from "@/core/entity";
import { sprite, transform } from "@/prefabs/component";

/** A system responsible for rendering sprite components in entities */
export const spriteRenderer = createSystem({
  id: "gamekit::sprite-renderer",
  componentFactories: [sprite, transform],
  render: async ({ entities }) => {
    for (const entity of entities) {
      const { src, size, layer, flip, crop } = getEntityComponent(entity, sprite)!;
      const { pos, rot, scale } = getEntityComponent(entity, transform)!;
      const img = await getImageAsset(src);

      drawImage(img, pos, rot, scale, size, layer, flip, crop);
    }
  },
});
