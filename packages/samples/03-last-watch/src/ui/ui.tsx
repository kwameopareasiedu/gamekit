import { createUI } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem, shipSystems } from "@/objects/ship.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { getAssetUrl } from "gamekit-engine/core/assets";
import { Slider } from "@/ui/slider.tsx";
import { Indicator } from "@/ui/indicator.tsx";
import { SVG } from "gamekit-engine/prefabs/ui";
import { Panel } from "@/ui/panel.tsx";

type UIState = {
  ship: Pick<ReturnType<typeof shipSystems>, "hull" | "reactor" | "radiator" | "shield" | "lifeSupport" | "powerOrder">;
};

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
        maxPower: 0,
        currentPower: 0,
        charging: false,
        strength: 0,
        maxStrength: 0,
        maxChargeRate: 0,
        chargeRate: 0,
        dischargeRate: 0,
      },
      lifeSupport: {
        maxPower: 0,
        currentPower: 0,
        enabled: false,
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
  get() {
    return (
      <div class="w-screen h-screen overflow-hidden flex items-end font-mono p-4 gap-4">
        <div class="min-w-90">
          <ReactorPanel />
        </div>

        <span class="flex-1" />

        <RadiatorPanel />
        <ShieldPanel />
        <LifeSupportPanel />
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
  const overheat = heat > state.ship.reactor.heatTolerance;
  const damage = heat > 0.925 * maxHeat;

  return (
    <Panel label="REACTOR" class="bg-lime-400/5 text-lime-400">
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

      <div class="flex items-center gap-2.5">
        <Indicator label="DMG" icon="hazard.svg" class="text-red-500" enabled={damage} />
        <Indicator label="Ovht" icon="overheat.svg" class="text-orange-500" enabled={overheat} />
      </div>

      <div class="">
        <div class="flex items-center justify-between">
          <small>POWER LIMIT</small>
          <small class="font-bold">{operating.toFixed(1)}GW</small>
        </div>

        <Slider
          min={0}
          step={100}
          max={state.ship.reactor.maxPower}
          value={state.ship.reactor.operatingPower}
          class="w-full bg-green-900 h-4 rounded-none cursor-pointer"
          thumbClass="bg-lime-400"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            setReactorOutputPower(parseInt(el.value));
          }}
        />
      </div>
    </Panel>
  );
}

function RadiatorPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.radiator.maxPower / 1000;
  const requestedPower = state.ship.radiator.requestedPower / 1000;
  const currentPower = state.ship.radiator.currentPower / 1000;
  const coolingRate = state.ship.radiator.coolingRate;
  const maxCoolingRate = state.ship.radiator.maxCoolingRate;
  const lowPower = currentPower < 0.75 * requestedPower;
  const fault = state.ship.radiator.fault;

  return (
    <Panel label="RADIATOR" class="bg-cyan-400/5 text-cyan-400">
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
      </div>

      <div class="flex items-center gap-2.5">
        <Indicator label="Flt" icon="danger.svg" class="text-red-500" enabled={fault} />
        <Indicator label="L.PW" icon="voltage.svg" class="text-orange-500" enabled={lowPower} />
      </div>

      <div class="">
        <div class="flex items-center justify-between">
          <small>DEMAND</small>
          <small class="font-bold">{requestedPower.toFixed(1)}GW</small>
        </div>

        <Slider
          min={0}
          step={100}
          max={state.ship.radiator.maxPower}
          value={state.ship.radiator.requestedPower}
          class="w-full appearance-none accent-cyan-400 bg-cyan-900 h-4 rounded-none cursor-pointer"
          thumbClass="bg-cyan-400"
          oninput={(e: Event) => {
            const el = e.target as HTMLInputElement;
            increaseRadiatorOutputPower(parseInt(el.value));
          }}
        />
      </div>
    </Panel>
  );
}

function ShieldPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.shield.maxPower / 1000;
  const currentPower = state.ship.shield.currentPower / 1000;
  const strengthPercent = (100 * state.ship.shield.strength) / state.ship.shield.maxStrength;
  const charging = state.ship.shield.charging;
  const lowPower = charging && currentPower < 0.05 * maxPower;
  const lowShield = strengthPercent < 35;

  return (
    <Panel label="SHIELD" class="bg-yellow-400/5 text-yellow-400">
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
          <SVG path="shield.svg" class="size-6 text-white" />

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
    </Panel>
  );
}

function LifeSupportPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.lifeSupport.maxPower / 1000;
  const currentPower = state.ship.lifeSupport.currentPower / 1000;
  const oxygenPercent = (100 * state.ship.lifeSupport.currentO2Level) / state.ship.lifeSupport.maxO2Level;
  const enabled = state.ship.lifeSupport.enabled;
  const lowPower = enabled && currentPower < 0.4 * maxPower;
  const lowOxygen = oxygenPercent < 35;

  return (
    <Panel label="LIFE SUPPORT" class="bg-pink-400/10 p-4 text-pink-400">
      <p class="absolute left-1/2 top-0 -translate-1/2 text-center font-bold! bg-black px-1">LIFE SUPPORT</p>

      <div class="border border-pink-400 p-4 space-y-2">
        <div class={"relative flex items-center gap-4"}>
          <img src={getAssetUrl("power.svg")} class="size-6" alt="power icon" />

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
          <img src={getAssetUrl("oxygen-tank.svg")} class="size-6" alt="oxygen icon" />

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
        <Indicator label="Shld" icon="oxygen.svg" class="text-red-500" enabled={lowOxygen} />
        <Indicator label="L.PW" icon="voltage.svg" class="text-orange-500" enabled={lowPower} />
      </div>

      <button
        class="w-full border border-pink-400 rounded-none data-[enabled=true]:bg-pink-400 data-[enabled=true]:text-black hover:cursor-pointer text-sm font-bold py-2"
        onclick={toggleLifeSupport}
        data-enabled={enabled}>
        {enabled ? "TURN OFF" : "TURN ON"}
      </button>
    </Panel>
  );
}

function setReactorOutputPower(power: number) {
  emitEvent(ShipEvent.SET_REACTOR_OPERATING_POWER, power);
}

function increaseRadiatorOutputPower(power: number) {
  emitEvent(ShipEvent.SET_RADIATOR_REQUESTED_POWER, power);
}

function toggleChargeShield() {
  emitEvent(ShipEvent.TOGGLE_SHIELD_CHARGE, 0);
}

function toggleLifeSupport() {
  emitEvent(ShipEvent.TOGGLE_LIFE_SUPPORT, 0);
}
