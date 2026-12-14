/** Represents a bounded area defined as `[x, y, width, height]` */
export type Bounds = [x: number, y: number, w: number, h: number];

/** Represents a strict 2-element array */
export type Vector2 = [x: number, y: number];

/** Represents the engine's smallest number, below which is practically 0 */
export const EPSILON = 1e-9;

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_";

/**
 * Checks if the given value is practically zero
 * @param {number} value The value to check
 * @returns {boolean} `true` if the given value is practically zero, else `false`
 */
export function isPracticallyZero(value: number): boolean {
  return Math.abs(value) < EPSILON;
}

/**
 * Checks if two numbers are practically equal
 * @param {number} a The first number to check
 * @param {number} b The second number to check
 * @returns {boolean} `true` if both numbers are practically equal, else `false`
 */
export function isPracticallyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < EPSILON;
}

/**
 * Clamps a value to a range of `min` and `max`
 * @param {number} value The number to clamp
 * @param {number} min The minimum range
 * @param {number} max The maximum range
 * @returns {number} The clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Cycles a value between a range of `min` and `max`
 * @param {number} value The number to cycle
 * @param {number} min The minimum range
 * @param {number} max The maximum range
 * @returns {number} The cycled value
 */
export function cycle(value: number, min: number, max: number): number {
  if (max < min) throw new Error("max must be greater than or equal to min");
  const dir = value < min ? 1 : value > max ? -1 : 0;

  if (dir !== 0) {
    const diff = max - min + 1;

    while (value < min || value > max) {
      value += dir * diff;
    }
  }

  return value;
}

/**
 * Returns the cosine of the given radian subject to the engine's tolerance
 * @param {number} rad The value (in radian)
 * @returns {number} The cosine of the value
 */
export function cos(rad: number): number {
  const converted = Math.cos(rad);
  return isPracticallyZero(converted) ? 0 : converted;
}

/**
 * Returns the sine of the given radian subject to the engine's tolerance
 * @param {number} rad The value (in radian)
 * @returns {number} The sine of the value
 */
export function sin(rad: number): number {
  const converted = Math.sin(rad);
  return isPracticallyZero(converted) ? 0 : converted;
}

/**
 * Converts a rotation in degree to radian
 * @param {number} deg The rotation in degrees
 * @returns {number} The converted rotation in radian
 */
export function degToRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Converts a rotation in radian to degrees
 * @param {number} rad The rotation in radian
 * @returns {number} The converted rotation in degrees
 */
export function radToDeg(rad: number): number {
  return rad * (180 / Math.PI);
}

/**
 * Generates a random decimal between `min` and `max`
 * @param {number} min The minimum range (inclusive)
 * @param {number} max The maximum range (exclusive)
 * @returns {number} The generated random decimal
 */
export function randFloat(min: number, max: number): number {
  if (max < min) throw new Error("max must be greater than or equal to min");
  return min + (max - min) * Math.random();
}

/**
 * Generates a random integer between `min` and `max`
 * @param {number} min The minimum range (inclusive)
 * @param {number} max The maximum range (exclusive)
 * @returns {number} The generated random integer
 */
export function randInt(min: number, max: number): number {
  return Math.floor(randFloat(min, max));
}

/**
 * Generates a random string with the given length
 * @param {number} len Length of generated string
 * @returns {string} The generated random string
 */
export function randString(len: number = 8): string {
  let gen = "";

  for (let i = 0; i < len; i++) {
    gen += CHARS[randInt(0, CHARS.length)];
  }

  return gen;
}

/**
 * Returns b1 bounds representing the intersection of `b1` and `b2`
 * @param {Bounds} b1 The first bounds
 * @param {Bounds} b2 The second bounds
 * @returns {Bounds} The intersection of `b1` and `b2`
 */
export function boundsIntersection(b1: Bounds, b2: Bounds): Bounds {
  const x1 = Math.max(b1[0], b2[0]);
  const y1 = Math.max(b1[1], b2[1]);
  const x2 = Math.min(b1[0] + b1[2], b2[0] + b2[2]);
  const y2 = Math.min(b1[1] + b1[3], b2[1] + b2[3]);

  return [x1, y1, x2 - x1, y2 - y1] as Bounds;
}

/**
 * Checks if one bounds fully contains another bounds or point
 * @param {Bounds} a The containing bounds
 * @param {Bounds|Vector2} b The contained bounds or point
 * @returns {boolean} `true` if bounds `a` fully contains bounds `b`, else `false`
 */
export function boundsContains(a: Bounds, b: Bounds | Vector2): boolean {
  return b.length === 4
    ? a[0] <= b[0] && a[1] <= b[1] && a[0] + a[2] >= b[0] + b[2] && a[1] + a[3] >= b[1] + b[3]
    : a[0] <= b[0] && b[0] <= a[0] + a[2] && a[1] <= b[1] && b[1] <= a[1] + a[3];
}

/**
 * Computes the area of the provided bounds
 * @param {Bounds} b The target bounds
 * @returns {number} The area of the bounds
 */
export function boundsArea(b: Bounds): number {
  return b[2] * b[3];
}

/**
 * Checks if two bounds intersect
 * @param {Bounds} b1 The first bounds
 * @param {Bounds} b2 The second bounds
 * @returns {boolean} `true` if the bounds intersect, else `false`
 */
export function boundsIntersect(b1: Bounds, b2: Bounds): boolean {
  const intersection = boundsIntersection(b1, b2);
  return intersection[2] > 0 && intersection[3] > 0;
}

/**
 * Linearly interpolates between two values
 * @param {number} start The start value
 * @param {number} end The end value
 * @param {number} scale The 0 to 1 scale of the interpolation
 * @returns {number} The interpolated value
 */
export function lerp(start: number, end: number, scale: number): number {
  return start + scale * (end - start);
}

/**
 * Linearly interpolates between two angles (in radian), wrapping the angle
 * around {@code 2π} in the negative direction if it's a shorter path to reach the desired angle
 * @param {number} start The start value
 * @param {number} end The end value
 * @param {number} scale The 0 to 1 scale of the interpolation
 * @returns {number} The interpolated angle (in radian)
 */
export function lerpAngle(start: number, end: number, scale: number) {
  const cos = (1.0 - scale) * Math.cos(start) + scale * Math.cos(end);
  const sin = (1.0 - scale) * Math.sin(start) + scale * Math.sin(end);
  return Math.atan2(sin, cos);
}

/**
 * Computes the magnitude of the vector
 * @param {Vector2} v The target vector
 * @returns {number} The magnitude of the vector */
export function vectorMag(v: Vector2): number {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
}

/**
 * Computes the squared magnitude of the vector
 * @param {Vector2} v The target vector
 * @returns {number} The squared magnitude of the vector */
export function vectorSqrMag(v: Vector2): number {
  return v[0] * v[0] + v[1] * v[1];
}

/**
 * Computes the distance between vectors
 * @param {Vector2} v1 The first vector
 * @param {Vector2} v2 The second vector
 * @returns {number} The distance between the vectors
 */
export function vectorDistance(v1: Vector2, v2: Vector2): number {
  return vectorMag([v2[0] - v1[0], v2[1] - v1[1]]);
}

/**
 * Computes the squared distance between vectors
 * @param {Vector2} v1 The first vector
 * @param {Vector2} v2 The second vector
 * @returns {number} The squared distance between the vectors
 */
export function vectorSqrDistance(v1: Vector2, v2: Vector2): number {
  return vectorSqrMag([v2[0] - v1[0], v2[1] - v1[1]]);
}

/**
 * Returns the normalized version of the vector
 * @param {Vector2} v The target vector
 * @returns {Vector2} The normalized vector
 */
export function vectorNorm(v: Vector2): Vector2 {
  const mag = vectorMag(v);
  return [v[0] / mag, v[1] / mag] as Vector2;
}

/**
 * Computes the dot product between two vectors
 * @param {Vector2} v1 The first vector
 * @param {Vector2} v2 The second vector
 * @returns {number} The dot product of the vectors
 */
export function vectorDot(v1: Vector2, v2: Vector2): number {
  const [v1x, v1y] = vectorNorm(v1);
  const [v2x, v2y] = vectorNorm(v2);
  return v1x * v2x + v1y * v2y;
}

/**
 * Computes the clockwise angle (in radian) between vectors
 * @param {Vector2} v1 The first vector
 * @param {Vector2} v2 The second vector
 * @returns {number} The angle between the vectors
 */
export function vectorAngle(v1: Vector2, v2: Vector2): number {
  const [v1x, v1y] = vectorNorm(v1);
  const [v2x, v2y] = vectorNorm(v2);
  const cross = v1y * v2x - v1x * v2y;
  const dot = v1x * v2x + v1y * v2y;
  const angle = Math.atan2(cross, dot);
  return angle < 0 ? angle + 2 * Math.PI : angle;
}

/**
 * Returns a unit vector from a given rotation
 * @param {number} rot The target rotation in radian
 * @param {Vector2} [out] A vector object to write the result to
 * (_When present the function does not create a new object. It writes the result directly to it_)
 */
export function vectorFromRotation(rot: number, out?: Vector2) {
  if (out) {
    out[0] = sin(rot);
    out[1] = cos(rot);
    return out;
  }

  return [sin(rot), cos(rot)] as Vector2;
}

/**
 * Transforms the given `point` into the local space described by `origin` and `direction`
 * @param {Vector2} origin The origin of the local space
 * @param {Vector2} forward The forward direction of the local space (I.e. the direction of +Y)
 * @param {Vector2} point The global point to transform
 * @param {Vector2} [out] A vector object to write the result to
 * (_When present the function does not create a new object. It writes the result directly to it_)
 */
export function worldPointToLocal(
  origin: Vector2,
  forward: Vector2,
  point: Vector2,
  out?: Vector2,
) {
  const right: Vector2 = [forward[1], -forward[0]];
  const pointToOrigin: Vector2 = [point[0] - origin[0], point[1] - origin[1]];
  const mag = vectorMag(pointToOrigin);
  const localX = mag * vectorDot(pointToOrigin, right) || 0;
  const localY = mag * vectorDot(pointToOrigin, forward) || 0;

  if (out) {
    out[0] = localX;
    out[1] = localY;
    return out;
  }

  return [localX, localY] as Vector2;
}
