import { cn, createUI } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem } from "@/objects/ship.ts";
import { emitEvent } from "gamekit-engine/core/scene";

export const userInterface = createUI({
  createState() {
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
          requestedPower: 0,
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
  },
  build({ state }) {
    return (
      <div class="fixed left-8 right-8 bottom-8 p-4 min-h-24 bg-white rounded-xl grid grid-cols-4 gap-4">
        <div>
          <p class="text-center font-bold!">REACTOR</p>

          <table class="table table-sm w-full">
            <tbody>
              <tr>
                <td>Max Power</td>
                <td class="text-right">{(state.ship.reactor.maxPower / 1000).toFixed(1)}GW</td>
              </tr>

              <tr>
                <td>Operating At</td>
                <td class="text-right">{(state.ship.reactor.operatingPower / 1000).toFixed(1)}GW</td>
              </tr>

              <tr>
                <td>Output</td>
                <td class="text-right">{(state.ship.reactor.outputPower / 1000).toFixed(1)}GW</td>
              </tr>

              <tr>
                <td>Integrity</td>
                <td class="text-right">{(state.ship.reactor.integrity * 100).toFixed(1)}%</td>
              </tr>

              <tr>
                <td>Efficiency</td>
                <td class="text-right">{(state.ship.reactor.efficiency * 100).toFixed(1)}%</td>
              </tr>

              <tr>
                <td>Heat Level</td>
                <td class="text-right">{state.ship.reactor.heat.toFixed(1)}kJ</td>
              </tr>
            </tbody>
          </table>

          <div class="grid grid-cols-2 gap-2">
            <button class="btn btn-danger btn-xs" onclick={decreaseReactorOutputPower}>
              -0.5GW
            </button>

            <button class="btn btn-success btn-xs" onclick={increaseReactorOutputPower}>
              +0.5GW
            </button>
          </div>
        </div>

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

        <div>
          <p class="text-center">Shield</p>
        </div>

        <div>
          <p class="text-center">Life Support</p>
        </div>
      </div>
    );
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.ship = data;
    },
  },
});

function increaseReactorOutputPower() {
  emitEvent(ShipEvent.UPDATE_REACTOR_OPERATING_POWER, 500);
}

function decreaseReactorOutputPower() {
  emitEvent(ShipEvent.UPDATE_REACTOR_OPERATING_POWER, -500);
}

function increaseRadiatorOutputPower() {
  emitEvent(ShipEvent.UPDATE_RADIATOR_OPERATING_POWER, 500);
}

function decreaseRadiatorOutputPower() {
  emitEvent(ShipEvent.UPDATE_RADIATOR_OPERATING_POWER, -500);
}
