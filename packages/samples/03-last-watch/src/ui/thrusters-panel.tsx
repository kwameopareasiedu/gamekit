import { SystemPanel } from "@/ui/system-panel.tsx";
import { Indicator } from "@/ui/indicator.tsx";
import { changePowerOrder, UIState } from "@/ui/common.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { ShipEvent } from "@/objects/ship.ts";
import { SVG } from "gamekit-engine/prefabs/ui";
import { Slider } from "@/ui/slider.tsx";

export function ThrustersPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.thrusters.maxPower / 1000;
  const powerDemand = state.ship.thrusters.powerDemand / 1000;
  const currentPower = state.ship.thrusters.currentPower / 1000;
  const velocity = state.ship.thrusters.velocity;
  const maxVelocity = state.ship.thrusters.maxVelocity;
  const lowPower = currentPower < 0.75 * powerDemand;

  return (
    <SystemPanel system="thrusters" class="bg-gray-400/5 text-gray-400" onreorder={changePowerOrder}>
      <div class="border border-gray-400/30 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <SVG path="power.svg" class="size-4" />

          <div class="relative flex-1 border border-gray-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">
              Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-gray-400/30"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - powerDemand)) / maxPower}% 0 0)` }}
            />

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-gray-400"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - currentPower)) / maxPower}% 0 0)` }}>
              <small class="font-bold text-black">
                Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <SVG path="fan.svg" class="size-4" />

          <div class="relative flex-1 border border-gray-400/30 grid place-items-center z-0 h-6">
            <small class="font-bold">
              Velocity [ {velocity.toFixed(1)}/{maxVelocity.toFixed(1)}m/s ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-gray-400"
              style={{ clipPath: `inset(0 ${(100 * (maxVelocity - velocity)) / maxVelocity}% 0 0)` }}>
              <small class="font-bold text-black">
                Velocity [ {velocity.toFixed(1)}/{maxVelocity.toFixed(1)}m/s ]
              </small>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5">
        {/*<Indicator label="Flt" icon="danger.svg" class="text-red-500" enabled={fault} />*/}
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
          max={state.ship.thrusters.maxPower}
          value={state.ship.thrusters.powerDemand}
          class="w-full appearance-none accent-gray-400 bg-gray-900 h-4 rounded-none cursor-pointer"
          thumbClass="bg-gray-400"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setThrustersPowerDemand(parseInt(el.value));
          }}
        />
      </div>
    </SystemPanel>
  );
}

function setThrustersPowerDemand(power: number) {
  emitEvent(ShipEvent.SET_THRUSTERS_POWER_DEMAND, power);
}
