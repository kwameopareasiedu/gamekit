import { createUI } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem } from "@/objects/ship.ts";
import { ReactorPanel } from "@/ui/reactor-panel.tsx";
import { RadiatorPanel } from "@/ui/radiator-panel.tsx";
import { ShieldPanel } from "@/ui/shield-panel.tsx";
import { LifeSupportPanel } from "@/ui/life-support-panel.tsx";
import { UIState } from "@/ui/common.ts";

export const userInterface = createUI({
  createState: (): UIState => {
    return {
      ship: {
        hull: {
          integrity: 0,
        },
        reactor: {
          integrity: 0,
          integrityLossRate: 0,
          maxPower: 0,
          outputPowerLimit: 0,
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
          powerDemand: 0,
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
  },
  get({ state }) {
    return (
      <div class="w-screen h-screen overflow-hidden flex items-end font-mono p-4 gap-4">
        <div class="min-w-90">
          <ReactorPanel />
        </div>

        <span class="flex-1" />

        {state.ship.powerOrder.map((sys) => {
          switch (sys) {
            case ShipSystem.RADIATOR:
              return <RadiatorPanel key={sys} />;
            case ShipSystem.SHIELD:
              return <ShieldPanel key={sys} />;
            case ShipSystem.LIFE_SUPPORT:
              return <LifeSupportPanel key={sys} />;
            default:
              return null;
          }
        })}
      </div>
    );
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.ship = data;
    },
  },
});
