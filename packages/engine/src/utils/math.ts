import { Bounds } from "@/utils/types";

export const EPSILON = 1e-6;

/** Returns `true` if the given value is less than the engine's epsilon, else `false` */
export function isPracticallyZero(value: number) {
  return Math.abs(value) < EPSILON;
}

/** Clamps the `value` to a range if the `min` and `max */
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

/** Returns a bounds representing the intersection of `a` and `b` */
export function boundsIntersection(a: Bounds, b: Bounds) {
  const x1 = Math.max(a[0], b[0]);
  const y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[0] + a[2], b[0] + b[2]);
  const y2 = Math.min(a[1] + a[3], b[1] + b[3]);

  return [x1, y1, x2 - x1, y2 - y1] as Bounds;
}

/** Checks if the first bounds `a` fully contains the second `b` */
export function boundsContains(a: Bounds, b: Bounds) {
  return (
    a[0] <= b[0] &&
    a[1] <= b[1] &&
    a[0] + a[2] >= b[0] + b[2] &&
    a[1] + a[3] >= b[1] + b[3]
  );
}

/** Computes the area of the provided bounds */
export function boundsArea(b: Bounds) {
  const positiveArea = b[2] >= 0 && b[3] >= 0;
  const sign = positiveArea ? 1 : -1;
  return sign * b[2] * b[3];
}

/** Checks if two bounds intersect */
export function boundsIntersect(b1: Bounds, b2: Bounds) {
  return boundsArea(boundsIntersection(b1, b2)) > 0;
}
