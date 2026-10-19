import { GameOverReason, ShipEvent, ShipSystem, shipSystems } from "@/objects/ship.ts";
import { emitEvent } from "gamekit-engine/core/scene";

export type UIState = {
  ship: Pick<
    ReturnType<typeof shipSystems>,
    "metrics" | "hull" | "reactor" | "thrusters" | "radiator" | "shield" | "lifeSupport" | "powerOrder"
  >;
  gameOver?: {
    state: boolean;
    reason: GameOverReason;
  };
};

export function changePowerOrder(system: ShipSystem, target: ShipSystem) {
  emitEvent(ShipEvent.CHANGE_POWER_ORDER, [system, target]);
}
