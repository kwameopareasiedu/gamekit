import { createSystem } from "gamekit-engine/core/system";
import { playerMarker } from "@/ecs/entities/player.ts";
import { KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_UP, keyHeld } from "gamekit-engine/core/input";
import { debug, getTimeDelta } from "gamekit-engine/utils/helpers";
import { getEntityComponent } from "gamekit-engine/core/entity";
import { transform } from "gamekit-engine/prefabs/component";
import { cos, isPracticallyZero, lerp, radToDeg, sin } from "gamekit-engine/utils/math";
import { focus, orient } from "gamekit-engine/core/camera";
import { orientListener } from "gamekit-engine/core/audio";

export const playerDriver = createSystem({
  id: "player-driver",
  componentFactories: [playerMarker],
  createState() {
    return {
      velocity: 0,
      maxVelocity: 250,
      acceleration: 1.25,
      deceleration: 1.5,
      turnSpeed: 0,
      maxTurnSpeed: 0.03,
      turnAcceleration: 2,
    };
  },
  update({ entities, state }) {
    const dt = getTimeDelta();
    const player = entities[0]!;
    const tx = getEntityComponent(player, transform)!;
    const { pos, rot } = tx;

    if (keyHeld(KEY_UP)) {
      state.velocity = lerp(state.velocity, state.maxVelocity, state.acceleration * dt);
    }

    if (keyHeld(KEY_DOWN)) {
      state.velocity = lerp(state.velocity, -state.maxVelocity, state.acceleration * dt);
    }

    if (!isPracticallyZero(state.velocity)) {
      state.velocity = lerp(state.velocity, 0, state.deceleration * dt);
      pos[0] += state.velocity * sin(rot) * dt;
      pos[1] += state.velocity * cos(rot) * dt;
      focus(...pos);
    }

    if (keyHeld(KEY_LEFT)) {
      state.turnSpeed = lerp(state.turnSpeed, -state.maxTurnSpeed, state.turnAcceleration * dt);
    }

    if (keyHeld(KEY_RIGHT)) {
      state.turnSpeed = lerp(state.turnSpeed, state.maxTurnSpeed, state.turnAcceleration * dt);
    }

    if (!isPracticallyZero(state.turnSpeed)) {
      state.turnSpeed = lerp(state.turnSpeed, 0, state.turnAcceleration * dt);
      tx.rot += state.turnSpeed;
      orientListener(tx.rot);
      orient(-tx.rot);
    }

//    debug("player", pos[0].toFixed(0), pos[1].toFixed(0), radToDeg(rot).toFixed(0));
  },
});
