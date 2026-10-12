import { cn, createUI, onmount, ref } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem } from "@/objects/ship.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { getAssetUrl } from "gamekit-engine/core/assets";

const createUiState = () => {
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
        minEfficiency: 0,
      },
      radiator: {
        enabled: false,
        maxPower: 0,
        requestedPower: 0,
        currentPower: 0,
        maxCoolingRate: 0,
        coolingRate: 0,
        efficiency: 0,
        fault: false,
      },
      shield: {
        enabled: false,
        maxCharge: 0,
        currentCharge: 0,
        dischargeRate: 0,
        maxPower: 0,
        currentPower: 0,
        maxChargingRate: 0,
        chargingRate: 0,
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
  build({ state }) {
    return (
      <div class="fixed left-8 right-8 bottom-8 border border-lime-400 overflow-hidden bg-white grid grid-cols-4 gap-4 font-mono">
        <ReactorPanel />

        <div>
          <p class="text-center font-bold">RADIATOR</p>

          <table class="table table-sm w-full">
            <tbody>
              <tr>
                <td colspan={2}>
                  <button
                    type="button"
                    class={cn(
                      "switch group relative inline-block w-10 h-6 border border-gray-300 rounded-full transition-colors",
                      "hover:cursor-pointer box-content data-[checked=true]:border-green-600",
                    )}
                    onclick={() => emitEvent(ShipEvent.TOGGLE_RADIATOR, !state.ship.radiator.enabled)}
                    data-checked={state.ship.radiator.enabled}>
                    <span
                      class={cn(
                        "absolute top-0 left-0 size-6 bg-gray-400 rounded-full shadow-2xl transition-transform transition-colors",
                        "group-data-[checked=true]:translate-x-[calc(100%-7px)] group-data-[checked=true]:bg-green-400",
                      )}
                    />
                  </button>
                </td>
              </tr>

              <tr>
                <td>Max Power Draw</td>
                <td class="text-right">{(state.ship.radiator.maxPower / 1000).toFixed(1)}GW</td>
              </tr>

              <tr>
                <td>Operating At</td>
                <td class="text-right">{(state.ship.radiator.requestedPower / 1000).toFixed(1)}GW</td>
              </tr>

              <tr>
                <td>Current Power</td>
                <td class="text-right">{(state.ship.radiator.currentPower / 1000).toFixed(1)}GW</td>
              </tr>
            </tbody>
          </table>

          <div
            class="grid grid-cols-2 gap-2 data-[enabled=false]:opacity-25 data-[enabled=false]:pointer-events-none"
            data-enabled={state.ship.radiator.enabled}>
            <button class="btn btn-danger btn-xs" onclick={decreaseRadiatorOutputPower}>
              -0.5GW
            </button>

            <button class="btn btn-success btn-xs" onclick={increaseRadiatorOutputPower}>
              +0.5GW
            </button>
          </div>
        </div>

        {/*<div>*/}
        {/*  <p class="text-center font-bold">SHIELD</p>*/}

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
        {/*            onclick={() => emitEvent(ShipEvent.TOGGLE_SHIELD, !state.ship.shield.enabled)}*/}
        {/*            data-checked={state.ship.shield.enabled}>*/}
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
        {/*        <td class="text-right">{(state.ship.shield.maxPower / 1000).toFixed(1)}GW</td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Current Power</td>*/}
        {/*        <td class="text-right">{(state.ship.shield.currentPower / 1000).toFixed(1)}GW</td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Shield Strength</td>*/}
        {/*        <td class="text-right">*/}
        {/*          {((state.ship.shield.currentCharge / state.ship.shield.maxCharge) * 100).toFixed(1)}%*/}
        {/*        </td>*/}
        {/*      </tr>*/}

        {/*      <tr>*/}
        {/*        <td>Charging Rate</td>*/}
        {/*        <td class="text-right">{state.ship.shield.chargingRate.toFixed(1)}MW</td>*/}
        {/*      </tr>*/}
        {/*    </tbody>*/}
        {/*  </table>*/}
        {/*</div>*/}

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
  const slider = ref<HTMLInputElement>();
  const state = getUiState<ReturnType<typeof createUiState>>();
  const max = state.ship.reactor.maxPower / 1000;
  const output = state.ship.reactor.outputPower / 1000;
  const operating = state.ship.reactor.operatingPower / 1000;
  const integrity = state.ship.reactor.integrity * 100;
  const heat = state.ship.reactor.heat;
  const maxHeat = state.ship.reactor.maxHeat;

  onmount(() => {
    //    slider.current!.addEventListener("input", (e) => {
    //      if (e.target instanceof HTMLInputElement) {
    //        slider.current!.value = clamp(parseFloat(slider.current!.value), 2000, 8000).toString();
    //        console.log((e.target as HTMLInputElement).value);
    //      }
    //    });
  });

  return (
    <div class="relative bg-black p-4 text-lime-400 space-y-4">
      <p class="absolute left-1/2 -translate-x-1/2 top-1.5 text-center font-bold! bg-black px-1">REACTOR</p>

      <div class="border border-lime-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("health.svg")} class="w-6 h-4" alt="power icon" />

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
              class="absolute left-0 top-0 size-full grid place-items-center bg-cyan-400/50"
              style={{ clipPath: `inset(0 ${(100 * (max - operating)) / max}% 0 0)` }}></div>

            <div
              class="absolute left-0 top-0 size-full grid place-items-center bg-lime-400"
              style={{ clipPath: `inset(0 ${(100 * (max - output)) / max}% 0 0)` }}>
              <small class="font-bold text-black">
                Power [ {output.toFixed(1)}/{max.toFixed(1)}GW ]
              </small>
            </div>
          </div>
        </div>

        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("temperature.svg")} class="size-6" alt="power icon" />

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
          <small>SET POWER</small>
          <small class="font-bold">{operating.toFixed(1)}GW</small>
        </div>

        <input
          ref={slider}
          type="range"
          min={0}
          step={100}
          value={state.ship.reactor.operatingPower}
          max={state.ship.reactor.maxPower}
          class="w-full appearance-none accent-lime-400 bg-green-600 h-1 rounded-none"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setReactorOutputPower(parseInt(el.value));
          }}
        />
      </div>
    </div>
  );
}

function setReactorOutputPower(power: number) {
  emitEvent(ShipEvent.SET_REACTOR_OPERATING_POWER, power);
}

function increaseRadiatorOutputPower() {
  emitEvent(ShipEvent.UPDATE_RADIATOR_OPERATING_POWER, 500);
}

function decreaseRadiatorOutputPower() {
  emitEvent(ShipEvent.UPDATE_RADIATOR_OPERATING_POWER, -500);
}
