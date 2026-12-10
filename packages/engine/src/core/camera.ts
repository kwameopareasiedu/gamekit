import { EPSILON, Vector2 } from "@/utils/math";

/** Represents camera view properties */
export interface Camera {
  /** The center position of the camera */
  readonly pos: [number, number];
  /** The camera rotation (z-axis) */
  rot: number;
  /** The camera zoom level */
  zoom: number;
  /** @internal Indicates that parameters have changed */
  dirty: boolean;
}

const camera: Camera = { pos: [0, 0], rot: 0, zoom: 1, dirty: false };

/** Moves the camera center to the given position
 * @param {number} x X-coordinate of the position
 * @param {number} y Y-coordinate of the position
 */
export function focusCamera(x: number, y: number) {
  if (camera.pos[0] !== x || camera.pos[1] !== y) {
    camera.pos[0] = x;
    camera.pos[1] = y;
    camera.dirty = true;
  }
}

/**
 * Sets the camera zoom level
 * @param {number} zoom Desired zoom level
 */
export function zoomCamera(zoom: number) {
  const clampedZ = Math.max(EPSILON, zoom);

  if (camera.zoom !== clampedZ) {
    camera.zoom = clampedZ;
    camera.dirty = true;
  }
}

/**
 * Sets the clockwise camera rotation
 * @param {number} rot Rotation in radian
 */
export function rotateCamera(rot: number) {
  if (camera.rot !== rot) {
    camera.rot = rot;
    camera.dirty = true;
  }
}

/**
 * Returns the camera object
 * @returns {Camera} The camera object
 */
export function getCamera(): Camera {
  return camera;
}

/**
 * Computes the world position of a `webgl` screen point
 * @param {Vector2} webglScreenPoint The screen point in `webgl` mode
 * @returns {Vector2} The world position corresponding to the screen point
 */
export function screenPointToWorld(webglScreenPoint: Vector2): Vector2 {
  const px = webglScreenPoint[0] / camera.zoom;
  const py = webglScreenPoint[1] / camera.zoom;
  const sin = Math.sin(camera.rot);
  const cos = Math.cos(camera.rot);

  return [cos * px - sin * py + camera.pos[0], sin * px + cos * py + camera.pos[1]];
}

/**
 * Computes the `webgl` screen position of a world point
 * @param {Vector2} worldPoint The world position
 * @returns {Vector2} The `webgl` screen position corresponding to the world point
 */
export function worldPointToScreen(worldPoint: Vector2): Vector2 {
  const sin = Math.sin(camera.rot);
  const cos = Math.cos(camera.rot);
  const px = worldPoint[0] - camera.pos[0];
  const py = worldPoint[1] - camera.pos[1];

  return [camera.zoom * (px * cos + py * sin), camera.zoom * (-px * sin + py * cos)];
}
