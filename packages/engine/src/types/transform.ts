/** Represents data describing the orientation of an object in 2D space */
export interface Transform {
  readonly pos: [number, number];
  readonly rot: number;
  readonly scale: [number, number];
}
