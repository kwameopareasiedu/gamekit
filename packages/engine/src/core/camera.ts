import { EPSILON } from "@/utils/math";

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
export function orientCamera(rot: number) {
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
