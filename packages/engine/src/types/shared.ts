/** Represents a bounded area defined as `[x, y, width, height]` */
export type Bounds = [x: number, y: number, w: number, h: number];

/** Represents a hot-module replaceable object */
export interface HmrAware {
  readonly __id: string;
  readonly __version: number;
}

/** Represents camera view properties */
export interface Camera {
  readonly pos: [number, number];
  rot: number;
  zoom: number;
}

/** Represents a strict 2-element array */
export type Vector2 = [x: number, y: number];

/** Represents a DOM element description */
export type Widget =
  | {
      readonly key?: string;
      readonly type: keyof HTMLElementTagNameMap;
      readonly elementType: "html";
      readonly props: Record<string, unknown>;
      readonly children: Widget[];
      element?: HTMLElement;
    }
  | {
      readonly key?: string;
      readonly type: "text";
      readonly elementType: "text";
      readonly props: { content: string };
      readonly children: Widget[];
      element?: Text;
    };

/** Represents a widget returning function */
export type FunctionWidget = (props: Record<string, unknown>) => Widget;
