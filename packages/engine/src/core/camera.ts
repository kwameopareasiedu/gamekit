import { EPSILON } from "@/utils/math";
import { Camera } from "@/types/shared";

const camera: Camera = { pos: [0, 0], rot: 0, zoom: 1 };

let updated = true;

/** Moves the camera to position (x, y) */
export function focus(x: number, y: number) {
  if (camera.pos[0] !== x || camera.pos[1] !== y) {
    camera.pos[0] = x;
    camera.pos[1] = y;
    updated = true;
  }
}

/** Sets the camera zoom */
export function zoom(zoom: number) {
  const clampedZ = Math.max(EPSILON, zoom);

  if (camera.zoom !== clampedZ) {
    camera.zoom = clampedZ;
    updated = true;
  }
}

/** Sets the camera rotate (radian) */
export function orient(rot: number) {
  if (camera.rot !== rot) {
    camera.rot = rot;
    updated = true;
  }
}

/** Returns the camera parameters */
export function getCamera() {
  return camera;
}

/** @internal Returns `true` if the camera has been updated else `false` */
export function cameraUpdated() {
  return updated;
}

/** @internal Resets the camera updated flag */
export function resetCameraUpdated() {
  updated = false;
}
