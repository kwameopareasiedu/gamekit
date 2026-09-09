/** Represents a hot-module replaceable object */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

/** Represents a bounded area defined as `[x, y, width, height]` */
export type Bounds = [x: number, y: number, w: number, h: number];

/** Represents a flip direction. `true` for both x and y */
export type Flip = "x" | "y" | boolean;
