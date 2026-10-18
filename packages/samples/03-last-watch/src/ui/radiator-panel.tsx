import { SystemPanel } from "@/ui/system-panel.tsx";
import { Indicator } from "@/ui/indicator.tsx";
import { changePowerOrder, UIState } from "@/ui/common.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { ShipEvent } from "@/objects/ship.ts";
import { SVG } from "gamekit-engine/prefabs/ui";
import { Slider } from "@/ui/slider.tsx";

export function RadiatorPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.radiator.maxPower / 1000;
  const powerDemand = state.ship.radiator.powerDemand / 1000;
  const currentPower = state.ship.radiator.currentPower / 1000;
  const coolingRate = state.ship.radiator.coolingRate;
  const maxCoolingRate = state.ship.radiator.maxCoolingRate;
  const lowPower = currentPower < 0.75 * powerDemand;
  const fault = state.ship.radiator.fault;

  return (
    <SystemPanel system="radiator" class="bg-cyan-400/5 text-cyan-400" onreorder={changePowerOrder}>
      <div class="border border-cyan-400/30 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <SVG path="power.svg" class="size-4" />

          <div class="relative flex-1 border border-cyan-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">
              Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-cyan-400/30"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - powerDemand)) / maxPower}% 0 0)` }}
            />

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-cyan-400"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - currentPower)) / maxPower}% 0 0)` }}>
              <small class="font-bold text-black">
                Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="fan.svg" class="size-4" />

          <div class="relative flex-1 border border-cyan-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">
              Cooling [ {coolingRate.toFixed(1)}/{maxCoolingRate.toFixed(1)}kJ ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-cyan-400"
              style={{ clipPath: `inset(0 ${(100 * (maxCoolingRate - coolingRate)) / maxCoolingRate}% 0 0)` }}>
              <small class="font-bold text-black">
                Cooling [ {coolingRate.toFixed(1)}/{maxCoolingRate.toFixed(1)}kJ ]
              </small>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5">
        <Indicator label="Flt" icon="danger.svg" class="text-red-500" enabled={fault} />
        <Indicator label="L.PW" icon="voltage.svg" class="text-orange-500" enabled={lowPower} />
      </div>

      <div class="">
        <div class="flex items-center justify-between">
          <small>DEMAND</small>
          <small class="font-bold">{powerDemand.toFixed(1)}GW</small>
        </div>

        <Slider
          min={0}
          step={100}
          max={state.ship.radiator.maxPower}
          value={state.ship.radiator.powerDemand}
          class="w-full appearance-none accent-cyan-400 bg-cyan-900 h-4 rounded-none cursor-pointer"
          thumbClass="bg-cyan-400"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setRadiatorPowerDemand(parseInt(el.value));
          }}
        />
      </div>
    </SystemPanel>
  );
}

function setRadiatorPowerDemand(power: number) {
  emitEvent(ShipEvent.SET_RADIATOR_POWER_DEMAND, power);
}
