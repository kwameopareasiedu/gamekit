import { createUI } from "gamekit-engine/core/ui";
import { ShipEvent, ShipSystem } from "@/objects/ship.ts";
import { ReactorPanel } from "@/ui/reactor-panel.tsx";
import { RadiatorPanel } from "@/ui/radiator-panel.tsx";
import { ShieldPanel } from "@/ui/shield-panel.tsx";
import { LifeSupportPanel } from "@/ui/life-support-panel.tsx";
import { UIState } from "@/ui/common.ts";
import { ThrustersPanel } from "@/ui/thrusters-panel.tsx";
import { SuffocationEffect } from "@/ui/suffocation-effect.tsx";
import { GameOver } from "@/ui/game-over.tsx";

export const userInterface = createUI({
  createState: (): UIState => {
    return {
      ship: {
        metrics: {
          currentDistance: 0,
          targetDistance: 0,
        },
        hull: {
          integrity: 0,
        },
        reactor: {
          integrity: 0,
          integrityLossRate: 0,
          maxPower: 0,
          powerDemand: 0,
          outputPower: 0,
          maxHeatingRate: 0,
          heatingRate: 0,
          heatTolerance: 0,
          maxHeat: 0,
          heat: 0,
          efficiency: 0,
        },
        thrusters: {
          maxPower: 0,
          powerDemand: 0,
          currentPower: 0,
          maxVelocity: 0,
          velocity: 0,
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
        powerOrder: [],
      },
    };
  },
  get({ state }) {
    return (
      <div class="size-full">
        <div class="absolute left-0 right-0 bottom-0 grid grid-cols-4 gap-2">
          {state.ship.powerOrder.map((sys) => {
            switch (sys) {
              case ShipSystem.THRUSTERS:
                return <ThrustersPanel key={sys} />;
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

          <ReactorPanel />
        </div>

        <SuffocationEffect />
        {state.gameOver && <GameOver reason={state.gameOver.reason} />}
      </div>
    );
  },
  react: {
    [ShipEvent.SYSTEMS_UPDATED]: ({ state, data }) => {
      state.ship = data;
    },
    [ShipEvent.GAME_OVER]: ({ state, data }) => {
      state.gameOver = { state: true, reason: data };
    },
  },
});
