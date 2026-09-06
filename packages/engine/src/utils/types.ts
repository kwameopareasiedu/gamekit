/** Represents a construct which is hot-module replaceable */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

/** Represents a bounded area defined as `[x, y, width, height]` */
export type Bounds = [number, number, number, number];

/** Represents the drawable bounds of the canvas */
export type Viewport = Bounds;

/** Represents a 4-element RGBA color array */
export type RGBA = Bounds;

/** Represents a flip axis */
export type FlipAxis = "x" | "y" | boolean;

/** Represents data describing the orientation of an object in 2D space */
export interface Transform {
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
}

/** Represents data required to draw an image */
export interface Sprite {
  readonly path: string;
  readonly size: [number, number];
  readonly layer: number;
  readonly flip: FlipAxis;
  readonly uv: Bounds;
}

/** Represents data that can be drawn to the screen */
export type Drawable = {
  readonly image: HTMLImageElement;
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
  readonly size: [number, number];
  readonly layer: number;
  readonly flip: FlipAxis;
  readonly uv: Bounds;
};

/** Represents a backend which translates drawables into screen operations */
export interface Backend {
  /** Gets the backend's features */
  readonly describe: () => BackendInfo;
  /** Initializes the backend */
  readonly init: (args: { canvas: HTMLCanvasElement; viewport: Viewport }) => void;
  /** Updates the backend parameters */
  readonly update: (args: { viewport?: Viewport; clearColor?: string }) => void;
  /** Executes a list of draw commands */
  readonly draw: (drawables: Drawable[]) => void;
}

/** Represents information about a rendering backend */
export interface BackendInfo {
  readonly maxTextureSize: number;
}
