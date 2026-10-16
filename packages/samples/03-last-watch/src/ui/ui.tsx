import { createUI, oncreate, state } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem, shipSystems } from "@/objects/ship.ts";
import { emitEvent, getUiState } from "gamekit-engine/core/scene";
import { getAssetUrl } from "gamekit-engine/core/assets";
import { cn } from "gamekit-engine/utils/helpers";
import { JSX } from "gamekit-engine/utils/jsx-runtime";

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
      <>
        <div class="fixed left-0 right-0 bottom-0 overflow-hidden grid grid-cols-4 font-mono">
          <ReactorPanel />
          <RadiatorPanel />
          <ShieldPanel />
          <LifeSupportPanel />
        </div>
      </>
    );
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.ship = data;
    },
  },
});

interface SliderProps extends Omit<JSX.IntrinsicElements["input"], "type"> {
  thumbClass?: string;
}

function Slider({ class: className, style, oninput, thumbClass, ...props }: SliderProps) {
  const [val, setVal] = state(parseInt(props.value?.toString() ?? "0") || 0);

  oncreate(() => console.log(val));

  return (
    <div class={cn("relative w-full", className)} style={style}>
      <input
        {...props}
        type="range"
        class="w-full appearance-none"
        oninput={(e: Event) => {
          const el = e.target as HTMLInputElement;
          const value = Number(el.value) || 0;
          const max = Number(props.max ?? "0");
          const percent = (100 * value) / max;
          setVal(percent);
          oninput?.(e);
        }}
      />

      <span
        class={cn("absolute text-white top-0 left-0 w-5 h-full z-10 pointer-events-none", thumbClass)}
        style={{ left: `${val}%`, transform: `translateX(${-val}%)` }}
      />
    </div>
  );
}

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

      <span class="flex-1" />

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
    <div class="relative flex flex-col bg-black p-4 text-yellow-400 gap-4">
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
        onclick={toggleChargeShield}
        data-charging={charging}>
        {charging ? "CHARGING" : "CHARGE"}
      </button>
    </div>
  );
}

function LifeSupportPanel() {
  const state = getUiState<UIState>();
  const maxPower = state.ship.lifeSupport.maxPower / 1000;
  const currentPower = state.ship.lifeSupport.currentPower / 1000;
  const oxygenPercent = (100 * state.ship.lifeSupport.currentO2Level) / state.ship.lifeSupport.maxO2Level;
  const enabled = state.ship.lifeSupport.enabled;

  return (
    <div class="relative flex flex-col bg-black p-4 text-pink-400 space-y-4">
      <p class="absolute left-1/2 -translate-x-1/2 top-1.5 text-center font-bold! bg-black px-1">LIFE SUPPORT</p>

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
          <img src={getAssetUrl("oxygen.svg")} class="size-6" alt="oxygen icon" />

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

      <span class="flex-1" />

      <button
        class="w-full border border-pink-400 rounded-none data-[enabled=true]:bg-pink-400 data-[enabled=true]:text-black hover:cursor-pointer text-sm font-bold py-2"
        onclick={toggleLifeSupport}
        data-enabled={enabled}>
        {enabled ? "TURN OFF" : "TURN ON"}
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

function toggleChargeShield() {
  emitEvent(ShipEvent.TOGGLE_SHIELD_CHARGE, 0);
}

function toggleLifeSupport() {
  emitEvent(ShipEvent.TOGGLE_LIFE_SUPPORT, 0);
}
