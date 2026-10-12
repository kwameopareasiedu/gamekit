import { createComponentFactory } from "gamekit-engine/core/component";
import { createEntity, getEntityComponent } from "gamekit-engine/core/entity";
import { emitEvent } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import { transform } from "gamekit-engine/prefabs/component";
import { getTimeDelta } from "gamekit-engine/utils/helpers";
import { clamp, lerp } from "gamekit-engine/utils/math";

export enum ShipEvent {
  SYSTEMS_UPDATED = "systems-updated",
  SET_REACTOR_OPERATING_POWER = "reactor::set-operating-power",
  TOGGLE_RADIATOR = "radiator::toggle",
  UPDATE_RADIATOR_OPERATING_POWER = "radiator::update-operating-power",
  TOGGLE_SHIELD = "shield::toggle",
  TOGGLE_LIFE_SUPPORT = "life-support::toggle",
}

export enum ShipSystem {
  RADIATOR = "radiator",
  SHIELD = "shield",
  LIFE_SUPPORT = "life-support",
}

const shipSystems = createComponentFactory(
  "ship-systems",
  () => ({
    hull: {
      /* Ship hull integrity */
      integrity: 1,
    },
    reactor: {
      /* Reactor integrity */
      integrity: 1,
      /* Max rated power output */
      maxPower: 10000,
      /* Current operating power set by player */
      operatingPower: 500,
      /* Output power of reactor (efficiency * operatingPower) */
      outputPower: 0,
      /* Max rate of heat generation when operating power is at max */
      maxHeatingRate: 500,
      /* Current heat generation rate (maxHeatingRate * operatingPower / maxPower) */
      heatingRate: 0,
      /* Heat build up before efficiency starts to drop */
      heatTolerance: 2500,
      /* Max heat build up before integrity starts to drop */
      maxHeat: 10000,
      /* Current heat build up (+= [heatingRate - radiator.coolingRate]) */
      heat: 0,
      /* Efficiency of reactor (max(minEfficiency, (1 - max(0, heat - heatTolerance) / maxHeat))) */
      efficiency: 1,
    },
    radiator: {
      /* Indicates whether radiator is enabled */
      enabled: false,
      /* Max power draw from reactor */
      maxPower: 6000,
      /* Requested power from reactor, set by player (<= maxPower) */
      requestedPower: 0,
      /* Current power supplied by reactor */
      currentPower: 0,
      /* Max rate of cooling */
      maxCoolingRate: 317,
      /* Rate of reactor heat dissipation ((fault ? 0.5 : 1) * (currentPower / maxPower) * maxCoolingRate) */
      coolingRate: 0,
      /* Efficiency of radiator (coolingRate / maxCoolingRate) */
      efficiency: 1,
      /* Coolant leakage indicator */
      fault: false,
    },
    shield: {
      /* Indicates whether shields are active (Disabled shields leaves ship's hull unprotected) */
      enabled: false,
      /* Max power draw from reactor */
      maxPower: 3500,
      /* Current power supplied by reactor */
      currentPower: 0,
      /* Max shield strength */
      maxCharge: 5000,
      /* Shield strength (If enabled, damage to ship subtracts from it. Drops over time when disabled) */
      currentCharge: 0,
      /* Max charging rate if current power == required power */
      maxChargingRate: 600,
      /* Current charging rate (currentPower / maxPower * maxChargingRate) */
      chargingRate: 0,
      /* Rate of charge loss when disabled */
      dischargeRate: 20,
    },
    lifeSupport: {
      /* Indicates if life support is online */
      enabled: false,
      /* Max power draw from reactor */
      maxPower: 2500,
      /* Current power supplied by reactor */
      currentPower: 0,
      /* Max rate of oxygen production if current power is same as required power */
      maxO2ProductionRate: 200,
      /* Current rate of oxygen production (currentPower / requiredPower * maxO2ProductionRate) */
      o2ProductionRate: 0,
      /* Max oxygen levels */
      maxO2Level: 4000,
      /* Current oxygen levels */
      currentO2Level: 4000,
      /* Minimum oxygen consumption rate (Normal if no hull breach) */
      minO2ConsumptionRate: 9,
      /* Oxygen discharge rate (minO2ConsumptionRate + Math.max(0, 2 * (1 - hull.integrity) * minO2ConsumptionRate)) */
      o2ConsumptionRate: 0,
    },
    powerOrder: [ShipSystem.LIFE_SUPPORT, ShipSystem.RADIATOR, ShipSystem.SHIELD],
  }),
  { requires: [transform] },
);

export const ship = createEntity("ship", [transform(), shipSystems()]);

export const shipUpdater = createSystem({
  id: "ship-updater",
  componentFactories: [shipSystems],
  start({ entities }) {
    for (const ship of entities) {
      const shipSystemsComp = getEntityComponent(ship, shipSystems)!;
      emitEvent(ShipEvent.SYSTEMS_UPDATED, shipSystemsComp);
    }
  },
  update({ entities }) {
    const dt = getTimeDelta();

    for (const ship of entities) {
      const shipSystemsComp = getEntityComponent(ship, shipSystems)!;
      const { reactor, radiator, shield, hull, lifeSupport, powerOrder } = shipSystemsComp;

      const effectiveReactorMaxPower = reactor.integrity * reactor.maxPower;
      reactor.operatingPower = clamp(reactor.operatingPower, 0, effectiveReactorMaxPower);
      reactor.outputPower = lerp(reactor.outputPower, reactor.operatingPower * reactor.efficiency, dt);
      reactor.heatingRate = (reactor.outputPower / reactor.maxPower) * reactor.maxHeatingRate;

      const effectiveHeatingRate = reactor.heatingRate - radiator.coolingRate;
      reactor.heat = Math.max(0, reactor.heat + effectiveHeatingRate * dt);

      const excessHeat = Math.max(0, reactor.heat - reactor.heatTolerance);
      reactor.efficiency = Math.max(0, 1 - excessHeat / reactor.maxHeat);

      if (reactor.heat > reactor.maxHeat && reactor.integrity > 0) {
        const integrityLossRate = (reactor.heat - reactor.maxHeat) / reactor.maxHeat;
        reactor.integrity = Math.max(0, reactor.integrity - integrityLossRate * dt);
      }

      // Power distribution
      let availablePower = reactor.outputPower;

      for (const sys of powerOrder) {
        let systemOperatingPower = 0;

        if (sys === ShipSystem.RADIATOR) {
          if (radiator.enabled) {
            radiator.requestedPower = Math.min(radiator.requestedPower, radiator.maxPower);
            radiator.currentPower = Math.min(radiator.requestedPower, availablePower);

            const faultMultiplier = radiator.fault ? 0.5 : 1;
            radiator.efficiency = faultMultiplier * (radiator.currentPower / radiator.maxPower);
            radiator.coolingRate = radiator.efficiency * radiator.maxCoolingRate;
            systemOperatingPower = radiator.currentPower;
          } else if (radiator.requestedPower > 0) {
            radiator.requestedPower = 0;
            radiator.coolingRate = 0;
            radiator.efficiency = 0;
          }
        } else if (sys === ShipSystem.SHIELD) {
          if (shield.enabled) {
            shield.currentPower = Math.min(shield.maxPower, availablePower);
            shield.chargingRate = (shield.currentPower / shield.maxPower) * shield.maxChargingRate;
            shield.currentCharge = clamp(shield.currentCharge + shield.chargingRate * dt, 0, shield.maxCharge);
            systemOperatingPower = shield.currentPower;
          } else if (shield.currentCharge > 0) {
            shield.currentCharge = clamp(shield.currentCharge - shield.dischargeRate * dt, 0, shield.maxCharge);
            shield.currentPower = 0;
            shield.chargingRate = 0;
          }
        } else if (sys === ShipSystem.LIFE_SUPPORT) {
          if (lifeSupport.enabled) {
            lifeSupport.currentPower = Math.min(lifeSupport.maxPower, availablePower);

            lifeSupport.o2ProductionRate =
              (lifeSupport.currentPower / lifeSupport.maxPower) * lifeSupport.maxO2ProductionRate;

            systemOperatingPower = lifeSupport.currentPower;
          } else if (lifeSupport.o2ProductionRate > 0) {
            lifeSupport.o2ProductionRate = 0;
          }

          lifeSupport.o2ConsumptionRate =
            lifeSupport.minO2ConsumptionRate + Math.max(0, 2 * (1 - hull.integrity) * lifeSupport.minO2ConsumptionRate);

          const netProductionRate = (lifeSupport.o2ProductionRate - lifeSupport.o2ConsumptionRate) * dt;
          lifeSupport.currentO2Level = clamp(lifeSupport.currentO2Level + netProductionRate, 0, lifeSupport.maxO2Level);
        }

        availablePower -= systemOperatingPower;
      }

      emitEvent(ShipEvent.SYSTEMS_UPDATED, shipSystemsComp);
    }
  },
  react: {
    [ShipEvent.SET_REACTOR_OPERATING_POWER]: ({ data, entities }) => {
      for (const ship of entities) {
        const { reactor } = getEntityComponent(ship, shipSystems)!;
        reactor.operatingPower = data as number;
      }
    },
    [ShipEvent.TOGGLE_RADIATOR]: ({ data, entities }) => {
      for (const ship of entities) {
        const { radiator } = getEntityComponent(ship, shipSystems)!;
        radiator.enabled = data as boolean;
      }
    },
    [ShipEvent.UPDATE_RADIATOR_OPERATING_POWER]: ({ data, entities }) => {
      for (const ship of entities) {
        const { radiator } = getEntityComponent(ship, shipSystems)!;
        radiator.requestedPower += data as number;
      }
    },
    [ShipEvent.TOGGLE_SHIELD]: ({ data, entities }) => {
      for (const ship of entities) {
        const { shield } = getEntityComponent(ship, shipSystems)!;
        shield.enabled = data as boolean;
      }
    },
    [ShipEvent.TOGGLE_LIFE_SUPPORT]: ({ data, entities }) => {
      for (const ship of entities) {
        const { lifeSupport } = getEntityComponent(ship, shipSystems)!;
        lifeSupport.enabled = data as boolean;
      }
    },
  },
});
