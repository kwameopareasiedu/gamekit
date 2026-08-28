import { Viewport } from "@/utils/types";

export interface BaseAttrs {
  readonly layer?: number;
}

export interface StrokeAttrs extends BaseAttrs {
  readonly color?: string;
  readonly thickness?: number;
  readonly cap?: "butt" | "round" | "square";
  readonly join?: "bevel" | "miter" | "round";
}

export interface Backend {
  /** Executes initialization code for the backend */
  readonly __internal__init: (args: { viewport: Viewport }) => void;
  /** Notifies the backend of a viewport update */
  readonly __internal__updateViewport: (viewport: Viewport) => void;
  /** Clears the screen with a color */
  readonly __internal__clearScreen: (color: string) => void;
  /** Draws a line from `(x1, y1)` to `(x2, y2)` */
  readonly __internal__drawLine: (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    attrs?: StrokeAttrs,
  ) => void;
  /** Draws a horizontal line from `(x1, y)` to `(x2, y)` */
  readonly __internal__drawLineH: (x1: number, x2: number, y: number, attrs?: StrokeAttrs) => void;
  /** Draws a vertical line from `(x, y1)` to `(x, y2)` */
  readonly __internal__drawLineV: (x: number, y1: number, y2: number, attrs?: StrokeAttrs) => void;
  /** Draws a center-origin image at (x, y) with the specified width and height */
  readonly __internal__drawImage: (
    image: ImageBitmap,
    x: number,
    y: number,
    w: number,
    h: number,
  ) => void;
}
