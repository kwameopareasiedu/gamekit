import { Bounds } from "@/utils/math";

/** Represents a flip direction. `true` for both x and y */
export type Flip = "x" | "y" | boolean;

/** Represents data describing the orientation of an object in 2D space */
export interface Transform {
  /** The [x, y] position */
  readonly pos: [number, number];
  /** The rotation in radian */
  readonly rot: number;
  /** The [x, y] scale */
  readonly scale: [number, number];
}

/** Represents data describing a sprite image */
export interface Sprite {
  /** Relative path from the `assets` directory */
  readonly src: string;
  /** Dimensions of the rendered image [w, h] */
  readonly size: [number, number];
  /** Offset of the sprite from the center [x, y] */
  readonly offset: [number, number];
  /** Index of layer on which to draw */
  readonly layer: number;
  /** The flip direction of the sprite */
  readonly flip: Flip;
  /** The [x, y, w, h] cropping bounds */
  readonly crop: Bounds;
  /** The opacity of the sprite */
  readonly opacity: number;
}

/** Represents data describing an animated sprite */
export interface AnimatedSprite {
  /** Relative path from the `assets` directory */
  readonly src: string;
  /** Dimensions of the rendered image [w, h] */
  readonly size: [number, number];
  /** Dimensions of each sprite in the sprite sheet [w, h] */
  readonly spriteSize: [number, number];
  /** Duration of the entire animation */
  readonly totalDuration: number;
  /** Offset of the sprite from the center [x, y] */
  readonly offset: [number, number];
  /** Index of layer on which to draw */
  readonly layer: number;
  /** The opacity of the sprite */
  readonly opacity: number;
  /** Bounds of individual sprites in the sprite sheet */
  readonly spriteBounds: [number, number, number, number][];
  /** @internal Index of current sprite */
  spriteIndex: number;
  /** @internal Duration remaining of current sprite */
  spriteDuration: number;
}
