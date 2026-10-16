import { ShipEvent, ShipSystem, shipSystems } from "@/objects/ship.ts";
import { emitEvent } from "gamekit-engine/core/scene";

export type UIState = {
  ship: Pick<ReturnType<typeof shipSystems>, "hull" | "reactor" | "radiator" | "shield" | "lifeSupport" | "powerOrder">;
};

export function changePowerOrder(system: ShipSystem, target: ShipSystem) {
  emitEvent(ShipEvent.CHANGE_POWER_ORDER, [system, target]);
}
