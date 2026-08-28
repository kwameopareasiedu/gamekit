/** Represents a construct which is hot-module replaceable */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

/** Represents the drawable bounds of the canvas viewport */
export type Viewport = [number, number, number, number];
