import { Bounds, Vector2 } from "@/types/shared";

export const EPSILON = 1e-6;
export const TWO_PI = 6.283185307179586;
export const HALF_PI = 1.5707963267948966;
export const DEGREES_TO_RADIANS = 0.017453292519943295;
export const RADIANS_TO_DEGREES = 57.29577951308232;

/** Returns `true` if the given value is less than the engine's epsilon, else `false` */
export function isPracticallyZero(value: number) {
  return Math.abs(value) < EPSILON;
}

/** Returns `true` if `abs(a - b)` is less than the engine's epsilon, else `false` */
export function isPracticallyEqual(a: number, b: number) {
  return Math.abs(a - b) < EPSILON;
}

/** Clamps the `value` to a range if the `min` and `max */
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

/** Converts a rotation in degree to radian */
export function degToRad(deg: number) {
  return deg * DEGREES_TO_RADIANS;
}

/** Converts a rotation in radian to degree */
export function radToDeg(rad: number) {
  return rad * RADIANS_TO_DEGREES;
}

/** Generates a random decimal between `min` (inclusive) and `max` (exclusive) */
export function randFloat(min: number, max: number) {
  if (max < min) throw new Error("max must be greater than or equal to min");
  return min + (max - min) * Math.random();
}

/** Generates a random integer between `min` (inclusive) and `max` (exclusive) */
export function randInt(min: number, max: number) {
  return Math.floor(randFloat(min, max));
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
  return a[0] <= b[0] && a[1] <= b[1] && a[0] + a[2] >= b[0] + b[2] && a[1] + a[3] >= b[1] + b[3];
}

/** Computes the area of the provided bounds */
export function boundsArea(b: Bounds) {
  return b[2] * b[3];
}

/** Checks if two bounds intersect */
export function boundsIntersect(b1: Bounds, b2: Bounds) {
  const intersection = boundsIntersection(b1, b2);
  return intersection[2] > 0 && intersection[3] > 0;
}

/** Linearly interpolates between two values using a specified rate */
export function lerp(start: number, end: number, rate: number) {
  return start + rate * (end - start);
}

/** Computes the magnitude of the vector */
export function vectorMag(v: Vector2) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
}

/** Computes the squared magnitude of the vector */
export function vectorSqrMag(v: Vector2) {
  return v[0] * v[0] + v[1] * v[1];
}

/** Computes the distance between vectors */
export function vectorDistance(v1: Vector2, v2: Vector2) {
  return vectorMag([v2[0] - v1[0], v2[1] - v1[1]]);
}

/** Computes the squared distance between vectors */
export function vectorSqrDistance(v1: Vector2, v2: Vector2) {
  return vectorSqrMag([v2[0] - v1[0], v2[1] - v1[1]]);
}

/** Returns the normalized version of the vector */
export function vectorNorm(v: Vector2) {
  const mag = vectorMag(v);
  return [v[0] / mag, v[1] / mag];
}

/** Computes the dot product between two vectors */
export function vectorDot(v1: Vector2, v2: Vector2) {
  const [v1x, v1y] = vectorNorm(v1);
  const [v2x, v2y] = vectorNorm(v2);
  return v1x * v2x + v1y * v2y;
}
