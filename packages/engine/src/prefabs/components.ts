import { createComponentFactory } from "@/core/component";
import { Transform } from "@/types/transform";
import { Bounds } from "@/types/common";
import { Sprite } from "@/types/sprite";

/**
 * Creates a metadata component consisting of a required `id` string and optional `description`,
 * `tags` and `categories`.
 */
export const metadata = createComponentFactory(
  "metadata",
  (data: { id: string; description?: string; tags?: string[]; categories?: string[] }) => data,
  { hmrFields: ["id", "description", "tags", "categories"] },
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
      layer: Math.max(0, data.layer ?? 0),
      flip: data.flip ?? false,
      crop: data.crop ?? [0, 0, 0, 0],
    } satisfies Sprite;
  },
  {
    requires: [transform],
    hmrFields: ["path", "size", "layer", "flip", "crop"],
  },
);
