import { Indicator } from "@/ui/indicator.tsx";
import { getUiState } from "gamekit-engine/core/scene";
import { UIState } from "@/ui/common.ts";

export function ReactorPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.reactor.maxPower / 1000;
  const outputPower = state.ship.reactor.outputPower / 1000;
  const powerDemand = state.ship.reactor.powerDemand / 1000;
  const integrity = state.ship.reactor.integrity * 100;
  const heat = state.ship.reactor.heat;
  const maxHeat = state.ship.reactor.maxHeat;
  const overheat = heat > state.ship.reactor.heatTolerance;
  const damage = heat > 0.925 * maxHeat;

  return (
    <div class="relative col-span-full flex items-center gap-4 p-4 font-mono bg-lime-400/5 text-lime-400">
      <p class="absolute top-0 left-1/2 -translate-x-1/2 text-center font-bold! bg-black px-1">REACTOR</p>

      <div class="relative flex-1 border grid place-items-center z-0">
        <small class="font-bold">Integrity [ {integrity.toFixed(0)}% ]</small>

        <div
          class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
          style={{ clipPath: `inset(0 ${100 - integrity}% 0 0)` }}
          data-integrity={integrity}>
          <small class="font-bold text-black">Integrity [ {integrity.toFixed(0)}% ]</small>
        </div>
      </div>

      <div class="relative flex-1 border grid place-items-center z-0">
        <small class="font-bold">
          Output [ {outputPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
        </small>

        <div
          class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
          style={{ clipPath: `inset(0 ${(100 * (maxPower - outputPower)) / maxPower}% 0 0)` }}>
          <small class="font-bold text-black">
            Output [ {outputPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
          </small>
        </div>

        <div
          class="absolute left-0 top-0 size-full grid place-items-center bg-orange-400/30"
          style={{ clipPath: `inset(0 ${(100 * (maxPower - powerDemand)) / maxPower}% 0 0)` }}
        />
      </div>

      <div class="relative flex-1 border border-orange-400 grid place-items-center z-0">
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

      <Indicator label="DMG" icon="hazard.svg" class="text-red-500" enabled={damage} />

      <Indicator label="Ovht" icon="overheat.svg" class="text-orange-500" enabled={overheat} />
    </div>
  );
}
