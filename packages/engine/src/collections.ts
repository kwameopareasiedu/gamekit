import { createSystem } from "@/core/system";
import { createComponentFactory } from "@/core/component";
import { Bounds, Flip } from "@/utils/types";
import { drawImage } from "@/rendering/renderer";
import { getAsset } from "@/core/assets";
import { getEntityComponent } from "@/core/entity";

/** Represents data describing the orientation of an object in 2D space */
export interface Transform {
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
}

/** Represents data describing a sprite image */
export interface Sprite {
  readonly path: string;
  readonly size: [number, number];
  readonly layer: number;
  readonly flip: Flip;
  readonly crop: Bounds;
}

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
  (data?: { pos?: [number, number]; rot?: number; scale?: [number, number] }) => {
    return {
      pos: data?.pos ?? [0, 0],
      rot: data?.rot ?? 0,
      scale: data?.scale ?? [1, 1],
    } satisfies Transform;
  },
);

/** Creates a sprite component to render images on an entity */
export const sprite = createComponentFactory(
  "sprite",
  (data: {
    path: string;
    size?: [number, number];
    layer?: number;
    flip?: "x" | "y" | boolean;
    crop?: Bounds;
  }) => {
    return {
      path: data.path,
      size: data.size ?? [24, 24],
      layer: data.layer ?? 0,
      flip: data.flip ?? false,
      crop: data.crop ?? [0, 0, 0, 0],
    } satisfies Sprite;
  },
  { requires: [transform] },
);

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
