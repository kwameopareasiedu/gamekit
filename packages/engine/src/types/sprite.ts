import { Bounds } from "@/types/common";

/** Represents a flip direction. `true` for both x and y */
export type Flip = "x" | "y" | boolean;

/** Represents data describing a sprite image */
export interface Sprite {
  readonly path: string;
  readonly size: [number, number];
  readonly layer: number;
  readonly flip: Flip;
  readonly crop: Bounds;
}
