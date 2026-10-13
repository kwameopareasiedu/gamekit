import { createUI } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem, shipSystems } from "@/objects/ship.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { getAssetUrl } from "gamekit-engine/core/assets";

type UIState = { ship: ReturnType<typeof shipSystems> };

const createUiState = (): UIState => {
  return {
    ship: {
      hull: {
        integrity: 0,
      },
      reactor: {
        integrity: 0,
        maxPower: 0,
        operatingPower: 0,
        outputPower: 0,
        maxHeatingRate: 0,
        heatingRate: 0,
        heatTolerance: 0,
        maxHeat: 0,
        heat: 0,
        efficiency: 0,
      },
      radiator: {
        maxPower: 0,
        requestedPower: 0,
        currentPower: 0,
        maxCoolingRate: 0,
        coolingRate: 0,
        efficiency: 0,
        fault: false,
      },
      shield: {
        strength: 0,
        maxStrength: 0,
        charging: false,
        maxPower: 0,
        currentPower: 0,
        maxChargeRate: 0,
        chargeRate: 0,
        dischargeRate: 0,
      },
      lifeSupport: {
        enabled: false,
        integrity: 0,
        maxPower: 0,
        requestedPower: 0,
        currentPower: 0,
        maxO2ProductionRate: 0,
        o2ProductionRate: 0,
        maxO2Level: 0,
        currentO2Level: 0,
        minO2ConsumptionRate: 0,
        o2ConsumptionRate: 0,
      },
      powerOrder: [ShipSystem.LIFE_SUPPORT, ShipSystem.RADIATOR, ShipSystem.SHIELD],
    },
  };
};

export const userInterface = createUI({
  createState: createUiState,
  build() {
    return (
      <div class="fixed left-0 right-0 bottom-0 overflow-hidden grid grid-cols-4 font-mono">
        <ReactorPanel />
        <RadiatorPanel />
        <ShieldPanel />

        {/*<div>*/}
        {/*  <p class="text-center font-bold">LIFE SUPPORT</p>*/}

        {/*  <table class="table table-sm w-full">*/}
        {/*    <tbody>*/}
        {/*      <tr>*/}
        {/*        <td colspan={2}>*/}
        {/*          <button*/}
        {/*            type="button"*/}
        {/*            class={cn(*/}
        {/*              "switch group relative inline-block w-10 h-6 border border-gray-300 rounded-full transition-colors",*/}
        {/*              "hover:cursor-pointer box-content data-[checked=true]:border-green-600",*/}
        {/*            )}*/}
        {/*            onclick={() => emitEvent(ShipEvent.TOGGLE_LIFE_SUPPORT, !state.ship.lifeSupport.enabled)}*/}
        {/*            data-checked={state.ship.lifeSupport.enabled}>*/}
        {/*            <span*/}
        {/*              class={cn(*/}
        {/*                "absolute top-0 left-0 size-6 bg-gray-400 rounded-full shadow-2xl transition-transform transition-colors",*/}
        {/*                "group-data-[checked=true]:translate-x-[calc(100%-7px)] group-data-[checked=true]:bg-green-400",*/}
        {/*              )}*/}
        {/*            />*/}
        {/*          </button>*/}
        {/*        </td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Max Power Draw</td>*/}
        {/*        <td class="text-right">{(state.ship.lifeSupport.maxPower / 1000).toFixed(1)}GW</td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Current Power</td>*/}
        {/*        <td class="text-right">{(state.ship.lifeSupport.currentPower / 1000).toFixed(1)}GW</td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Oxygen Level</td>*/}
        {/*        <td class="text-right">*/}
        {/*          {((state.ship.lifeSupport.currentO2Level / state.ship.lifeSupport.maxO2Level) * 100).toFixed(1)}%*/}
        {/*        </td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Net Production Rate</td>*/}
        {/*        <td class="text-right">*/}
        {/*          {(state.ship.lifeSupport.o2ProductionRate - state.ship.lifeSupport.o2ConsumptionRate).toFixed(1)}*/}
        {/*        </td>*/}
        {/*      </tr>*/}
        {/*    </tbody>*/}
        {/*  </table>*/}
        {/*</div>*/}
      </div>
    );
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.ship = data;
    },
  },
});

function ReactorPanel() {
  const state = getUiState<UIState>();
  const max = state.ship.reactor.maxPower / 1000;
  const output = state.ship.reactor.outputPower / 1000;
  const operating = state.ship.reactor.operatingPower / 1000;
  const integrity = state.ship.reactor.integrity * 100;
  const heat = state.ship.reactor.heat;
  const maxHeat = state.ship.reactor.maxHeat;

  return (
    <div class="relative bg-black p-4 text-lime-400 space-y-4">
      <p class="absolute left-1/2 -translate-x-1/2 top-1.5 text-center font-bold! bg-black px-1">REACTOR</p>

      <div class="border border-lime-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("health.svg")} class="w-6 h-4" alt="integrity icon" />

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
          <img src={getAssetUrl("power.svg")} class="size-6" alt="power icon" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">
              Output [ {output.toFixed(1)}/{max.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400/30"
              style={{ clipPath: `inset(0 ${(100 * (max - operating)) / max}% 0 0)` }}
            />

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
              style={{ clipPath: `inset(0 ${(100 * (max - output)) / max}% 0 0)` }}>
              <small class="font-bold text-black">
                Output [ {output.toFixed(1)}/{max.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("temperature.svg")} class="size-6" alt="temperatur icon" />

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

      <div class="">
        <div class="flex items-center justify-between">
          <small>TARGET OUTPUT</small>
          <small class="font-bold">{operating.toFixed(1)}GW</small>
        </div>

        <input
          type="range"
          min={0}
          step={100}
          value={state.ship.reactor.operatingPower}
          max={state.ship.reactor.maxPower}
          class="w-full appearance-none accent-lime-400 bg-green-900 h-4 rounded-none cursor-pointer"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setReactorOutputPower(parseInt(el.value));
          }}
        />
      </div>
    </div>
  );
}

function RadiatorPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.radiator.maxPower / 1000;
  const requestedPower = state.ship.radiator.requestedPower / 1000;
  const currentPower = state.ship.radiator.currentPower / 1000;
  const coolingRate = state.ship.radiator.coolingRate;
  const maxCoolingRate = state.ship.radiator.maxCoolingRate;
  const efficiency = state.ship.radiator.efficiency * 100;
  const fault = state.ship.radiator.fault;

  return (
    <div class="relative bg-black p-4 text-cyan-400 space-y-4">
      <p class="absolute left-1/2 -translate-x-1/2 top-1.5 text-center font-bold! bg-black px-1">RADIATOR</p>

      <div class="border border-cyan-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("power.svg")} class="size-6" alt="power icon" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">
              Power [ {currentPower.toFixed(1)}/{maxPower.toFixed(1)}GW ]
            </small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-cyan-400/30"
              style={{ clipPath: `inset(0 ${(100 * (maxPower - requestedPower)) / maxPower}% 0 0)` }}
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
          <img src={getAssetUrl("fan.svg")} class="size-6" alt="fan icon" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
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

        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("warn.svg")} class="size-6" alt="fan icon" />

          <div
            class="group flex-1 border border-slate-800 grid place-items-center z-0 h-6 data-[fault=true]:bg-red-400 data-[fault=true]:border-red-500"
            data-fault={fault}>
            <small class="font-bold text-slate-800 group-[&[data-fault=true]]:text-black text-xs">
              {fault ? `FAULT DETECTED!!! EFFICIENCY: ${efficiency.toFixed(1)}%` : "NO FAULT DETECTED"}
            </small>
          </div>
        </div>
      </div>

      <div class="">
        <div class="flex items-center justify-between">
          <small>DEMAND</small>
          <small class="font-bold">{requestedPower.toFixed(1)}GW</small>
        </div>

        <input
          type="range"
          min={0}
          step={100}
          max={state.ship.radiator.maxPower}
          value={state.ship.radiator.requestedPower}
          class="w-full appearance-none accent-cyan-400 bg-cyan-900 h-4 rounded-none cursor-pointer"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            increaseRadiatorOutputPower(parseInt(el.value));
          }}
        />
      </div>
    </div>
  );
}

function ShieldPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.shield.maxPower / 1000;
  const currentPower = state.ship.shield.currentPower / 1000;
  const strengthPercent = (100 * state.ship.shield.strength) / state.ship.shield.maxStrength;
  const charging = state.ship.shield.charging;

  return (
    <div class="relative flex flex-col bg-black p-4 text-yellow-400 space-y-4">
      <p class="absolute left-1/2 -translate-x-1/2 top-1.5 text-center font-bold! bg-black px-1">SHIELD</p>

      <div class="border border-yellow-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("power.svg")} class="size-6" alt="power icon" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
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
          <img src={getAssetUrl("shield.svg")} class="size-6" alt="shield icon" />

          <div class="relative flex-1 border grid place-items-center z-0 h-6">
            <small class="font-bold">Strength [ {strengthPercent.toFixed(1)}% ]</small>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-yellow-400"
              style={{ clipPath: `inset(0 ${100 - strengthPercent}% 0 0)` }}>
              <small class="font-bold text-black">Strength [ {strengthPercent.toFixed(1)}% ]</small>
            </div>
          </div>
        </div>
      </div>

      <span class="flex-1" />

      <button
        class="w-full border border-yellow-400 rounded-none data-[charging=true]:bg-yellow-400 data-[charging=true]:text-black hover:cursor-pointer text-sm font-bold py-2"
        onclick={toggleShieldCharge}
        data-charging={charging}>
        {charging ? "CHARGING" : "CHARGE"}
      </button>
    </div>
  );
}

function setReactorOutputPower(power: number) {
  emitEvent(ShipEvent.SET_REACTOR_OPERATING_POWER, power);
}

function increaseRadiatorOutputPower(power: number) {
  emitEvent(ShipEvent.SET_RADIATOR_REQUESTED_POWER, power);
}

function toggleShieldCharge() {
  emitEvent(ShipEvent.TOGGLE_SHIELD_CHARGE, 0);
}
