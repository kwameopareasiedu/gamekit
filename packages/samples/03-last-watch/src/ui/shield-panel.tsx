import { Indicator } from "@/ui/indicator.tsx";
import { ShipEvent } from "@/objects/ship.ts";
import { SystemPanel } from "@/ui/system-panel.tsx";
import { changePowerOrder, UIState } from "@/ui/common.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { SVG } from "gamekit-engine/prefabs/ui";

export function ShieldPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.shield.maxPower / 1000;
  const currentPower = state.ship.shield.currentPower / 1000;
  const strengthPercent = (100 * state.ship.shield.strength) / state.ship.shield.maxStrength;
  const charging = state.ship.shield.charging;
  const lowPower = charging && currentPower < 0.05 * maxPower;
  const lowShield = strengthPercent < 35;

  return (
    <SystemPanel system="shield" class="bg-yellow-400/5 text-yellow-400" onreorder={changePowerOrder}>
      <div class="border border-yellow-400/30 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <SVG path="power.svg" class="w-4 h-4" />

          <div class="relative flex-1 border border-yellow-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">
              Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-yellow-400"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - currentPower)) / maxPower}% 0 0)` }}>
              <small class="font-bold text-black">
                Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="shield.svg" class="size-4 text-white" />

          <div class="relative flex-1 border border-yellow-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">Strength [ {strengthPercent.toFixed(1)}% ]</small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-yellow-400"
              style={{ clipPath: `inset(0 ${100 - strengthPercent}% 0 0)` }}>
              <small class="font-bold text-black">Strength [ {strengthPercent.toFixed(1)}% ]</small>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5">
        <Indicator label="Shld" icon="shield.svg" class="text-red-500" enabled={lowShield} />
        <Indicator label="L.PW" icon="voltage.svg" class="text-orange-500" enabled={lowPower} />
      </div>

      <button
        class="w-full border border-yellow-400 rounded-none data-[charging=true]:bg-yellow-400 data-[charging=true]:text-black hover:cursor-pointer text-sm font-bold py-2"
        onclick={toggleChargeShield}
        data-charging={charging}>
        {charging ? "CHARGING" : "CHARGE"}
      </button>
    </SystemPanel>
  );
}

function toggleChargeShield() {
  emitEvent(ShipEvent.TOGGLE_SHIELD_CHARGE);
}
