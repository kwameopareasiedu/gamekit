import { Bounds } from "@/utils/math";

/** Represents a flip direction. `true` for both x and y */
export type Flip = "x" | "y" | boolean;

/** Represents data describing a sprite image */
export interface Sprite {
  readonly src: string;
  readonly size: [number, number];
  readonly offset: [number, number];
  readonly layer: number;
  readonly flip: Flip;
  readonly crop: Bounds;
  readonly opacity: number;
}

/** Represents data describing the orientation of an object in 2D space */
export interface Transform {
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
}
