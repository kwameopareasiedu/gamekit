import { EPSILON } from "@/utils/math";

/** Represents camera view properties */
export interface Camera {
  readonly pos: [number, number];
  rot: number;
  zoom: number;
  dirty: boolean;
}

const camera: Camera = { pos: [0, 0], rot: 0, zoom: 1, dirty: false };

/** Moves the camera to position (x, y) */
export function focusCamera(x: number, y: number) {
  if (camera.pos[0] !== x || camera.pos[1] !== y) {
    camera.pos[0] = x;
    camera.pos[1] = y;
    camera.dirty = true;
  }
}

/** Sets the camera zoom level */
export function zoomCamera(zoom: number) {
  const clampedZ = Math.max(EPSILON, zoom);

  if (camera.zoom !== clampedZ) {
    camera.zoom = clampedZ;
    camera.dirty = true;
  }
}

/** Sets the camera rotate (radian) */
export function orientCamera(rot: number) {
  if (camera.rot !== rot) {
    camera.rot = rot;
    camera.dirty = true;
  }
}

/** Returns the camera parameters */
export function getCamera() {
  return camera;
}
