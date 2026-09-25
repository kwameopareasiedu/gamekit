import { createSystem } from "gamekit-engine/core/system";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { lookAt } from "gamekit-engine/core/camera";
import { clamp, isPracticallyEqual, lerp } from "gamekit-engine/utils/math";
import { getResolution } from "gamekit-engine/core/app";

export const cameraPlayerTracking = createSystem({
  id: "camera-player-tracking",
  createState() {
    return {
      playerPos: [0, 0],
      cameraPos: [0, 0],
      targetPos: [0, 0],
    };
  },
  update({ state }) {
    const worldSize = 768;
    const res = getResolution();
    const limX = Math.abs(worldSize - res[0]) / 2;
    const limY = Math.abs(worldSize - res[1]) / 2;
    const trackingSpeed = 2.5;
    const dt = getTimeDelta();

    state.targetPos[0] = clamp(state.playerPos[0], -limX, limX);
    state.targetPos[1] = clamp(state.playerPos[1], -limY, limY);
    state.cameraPos[0] = lerp(state.cameraPos[0], state.targetPos[0], trackingSpeed * dt);
    state.cameraPos[1] = lerp(state.cameraPos[1], state.targetPos[1], trackingSpeed * dt);

    if (
      !isPracticallyEqual(state.cameraPos[0], state.targetPos[0]) ||
      !isPracticallyEqual(state.cameraPos[1], state.targetPos[1])
    ) {
      lookAt(state.cameraPos[0], state.cameraPos[1]);
    }
  },
  react({ state, events }) {
    const playerPosEvt = events["player-pos"]?.[0];
    if (playerPosEvt) state.playerPos = playerPosEvt?.data ?? null;
  },
});
