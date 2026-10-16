import { SystemPanel } from "@/ui/system-panel.tsx";
import { Indicator } from "@/ui/indicator.tsx";
import { Slider } from "@/ui/slider.tsx";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { SVG } from "gamekit-engine/prefabs/ui";
import { ShipEvent } from "@/objects/ship.ts";
import { UIState } from "@/ui/common.ts";

export function ReactorPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.reactor.maxPower / 1000;
  const outputPower = state.ship.reactor.outputPower / 1000;
  const outputLimit = state.ship.reactor.outputPowerLimit / 1000;
  const integrity = state.ship.reactor.integrity * 100;
  const heat = state.ship.reactor.heat;
  const maxHeat = state.ship.reactor.maxHeat;
  const overheat = heat > state.ship.reactor.heatTolerance;
  const damage = heat > 0.925 * maxHeat;

  return (
    <SystemPanel system="reactor" class="bg-lime-400/5 text-lime-400">
      <div class="border border-lime-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <SVG path="health.svg" class="size-4" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">Integrity [ {integrity.toFixed(0)}% ]</small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
              style={{ clipPath: `inset(0 ${100 - integrity}% 0 0)` }}
              data-integrity={integrity}>
              <small class="font-bold text-black">Integrity [ {integrity.toFixed(0)}% ]</small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="power.svg" class="size-4" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">
              Output [ {outputPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400/30"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - outputLimit)) / maxPower}% 0 0)` }}
            />

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - outputPower)) / maxPower}% 0 0)` }}>
              <small class="font-bold text-black">
                Output [ {outputPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="temperature.svg" class="size-4" />

          <div class="relative flex-1 border border-orange-400 grid place-items-center z-0 h-6">
            <small class="font-bold text-orange-300">
              Heat [ {heat.toFixed(1)}/{maxHeat.toFixed(1)}kJ ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-orange-400"
              style={{ clipPath: `inset(0 ${(100 * (maxHeat - heat)) / maxHeat}% 0 0)` }}>
              <small class="font-bold text-black">
                Heat [ {heat.toFixed(1)}/{maxHeat.toFixed(1)}kJ ]
              </small>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5">
        <Indicator label="DMG" icon="hazard.svg" class="text-red-500" enabled={damage} />
        <Indicator label="Ovht" icon="overheat.svg" class="text-orange-500" enabled={overheat} />
      </div>

      <div class="">
        <div class="flex items-center justify-between">
          <small>POWER LIMIT</small>
          <small class="font-bold">{outputLimit.toFixed(1)}GW</small>
        </div>

        <Slider
          min={0}
          step={100}
          max={state.ship.reactor.maxPower}
          value={state.ship.reactor.outputPowerLimit}
          class="w-full bg-green-900 h-4 rounded-none cursor-pointer"
          thumbClass="bg-lime-400"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setReactorOutputLimit(parseInt(el.value));
          }}
        />
      </div>
    </SystemPanel>
  );
}

function setReactorOutputLimit(limit: number) {
  emitEvent(ShipEvent.SET_REACTOR_OUTPUT_LIMIT, limit);
}
