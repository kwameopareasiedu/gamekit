import { EPSILON } from "@/utils/math";
import { Camera } from "@/types/shared";

const camera: Camera = { x: 0, y: 0, rot: 0, zoom: 1 };

let updated = true;

/** Moves the camera to position (x, y) */
export function lookAt(x: number, y: number) {
  if (camera.x !== x || camera.y !== y) {
    camera.x = x;
    camera.y = y;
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

/** @internal Returns the camera parameters */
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
