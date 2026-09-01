import { createSystem } from "@/core/system";
import { createComponentFactory } from "@/core/component";
import { Bounds, Sprite } from "@/utils/types";
import { drawImage } from "@/rendering/renderer";
import { getAsset } from "@/core/assets";
import { getEntityComponent } from "@/core/entity";

/**
 * Creates a metadata component consisting of a required `id` string and optional `description`,
 * `tags` and `categories`.
 */
export const metadata = createComponentFactory(
  "metadata",
  (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
);

/** Creates a transform component which contains position, rotation and scale data */
export const transform = createComponentFactory(
  "transform",
  (data?: { pos?: [number, number]; rot?: number; scale?: [number, number] }) => ({
    pos: data?.pos ?? [0, 0],
    rot: data?.rot ?? 0,
    scale: data?.scale ?? [1, 1],
  }),
);

/** Creates a sprite component to render images on an entity */
export const sprite = createComponentFactory(
  "sprite",
  (data: {
    path: string;
    size?: [number, number];
    layer?: number;
    flip?: "x" | "y" | boolean;
    uv?: Bounds;
  }) =>
    ({
      path: data.path,
      size: data.size ?? [24, 24],
      layer: data.layer ?? 0,
      flip: data.flip ?? false,
      uv: data.uv ?? [0, 0, 1, 1],
    }) satisfies Sprite,
  { requires: [transform] },
);

/** A system responsible for rendering sprite components in entities */
export const spriteRenderer = createSystem({
  id: "sprite-renderer",
  componentFactories: [sprite],
  render: (_, entities) => {
    for (const entity of entities) {
      const { path, size, layer, flip, uv } = getEntityComponent(entity, sprite);
      const { pos, rot, scale } = getEntityComponent(entity, transform);
      const img = getAsset<string, HTMLImageElement>(path);

      drawImage(img, pos, rot, scale, size, layer, flip, uv);
    }
  },
});
