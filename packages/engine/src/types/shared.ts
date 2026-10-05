/** Represents a bounded area defined as `[x, y, width, height]` */
export type Bounds = [x: number, y: number, w: number, h: number];

/** Represents a hot-module replaceable object */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

export interface Camera {
  readonly pos: [number, number]
  rot: number;
  zoom: number;
}

export type Vector2 = [x: number, y: number];
