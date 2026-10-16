import { ShipEvent } from "@/objects/ship.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { changePowerOrder, UIState } from "@/ui/common.ts";
import { SystemPanel } from "@/ui/system-panel.tsx";
import { SVG } from "gamekit-engine/prefabs/ui";
import { Indicator } from "@/ui/indicator.tsx";

export function LifeSupportPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.lifeSupport.maxPower / 1000;
  const currentPower = state.ship.lifeSupport.currentPower / 1000;
  const oxygenPercent = (100 * state.ship.lifeSupport.currentO2Level) / state.ship.lifeSupport.maxO2Level;
  const enabled = state.ship.lifeSupport.enabled;
  const lowPower = enabled && currentPower < 0.4 * maxPower;
  const lowOxygen = oxygenPercent < 35;

  return (
    <SystemPanel system="life-support" class="bg-pink-400/10 p-4 text-pink-400" onreorder={changePowerOrder}>
      <p class="absolute left-1/2 top-0 -translate-1/2 text-center font-bold! bg-black px-1">LIFE SUPPORT</p>

      <div class="border border-pink-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <SVG path="power.svg" class="w-4" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">
              Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-pink-400"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - currentPower)) / maxPower}% 0 0)` }}>
              <small class="font-bold text-black">
                Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="oxygen-tank.svg" class="size-4" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">Oxygen [ {oxygenPercent.toFixed(1)}% ]</small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-pink-400"
              style={{ clipPath: `inset(0 ${100 - oxygenPercent}% 0 0)` }}>
              <small class="font-bold text-black">Oxygen [ {oxygenPercent.toFixed(1)}% ]</small>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5">
        <Indicator label="L.O2" icon="oxygen.svg" class="text-red-500" enabled={lowOxygen} />
        <Indicator label="L.PW" icon="voltage.svg" class="text-orange-500" enabled={lowPower} />
      </div>

      <button
        class="w-full border border-pink-400 rounded-none data-[enabled=true]:bg-pink-400 data-[enabled=true]:text-black hover:cursor-pointer text-sm font-bold py-2"
        onclick={toggleLifeSupport}
        data-enabled={enabled}>
        {enabled ? "TURN OFF" : "TURN ON"}
      </button>
    </SystemPanel>
  );
}

function toggleLifeSupport() {
  emitEvent(ShipEvent.TOGGLE_LIFE_SUPPORT);
}
