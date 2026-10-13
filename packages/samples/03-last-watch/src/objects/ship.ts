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
  SET_RADIATOR_REQUESTED_POWER = "radiator::set-requested-power",
  TOGGLE_SHIELD_CHARGE = "shield::toggle-charge",
  TOGGLE_LIFE_SUPPORT = "life-support::toggle",
}

export enum ShipSystem {
  RADIATOR = "radiator",
  SHIELD = "shield",
  LIFE_SUPPORT = "life-support",
}

export const shipSystems = createComponentFactory(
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
      /* Max power draw from reactor */
      maxPower: 3500,
      /* Current power supplied by reactor */
      currentPower: 0,
      /* Indicates whether shields are charging */
      charging: false,
      /* Shield strength (Discharges over time when not charging) */
      strength: 0,
      /* Max shield strength */
      maxStrength: 5000,
      /* Max charging rate if current power == required power */
      maxChargeRate: 240,
      /* Current charging rate (currentPower / maxPower * maxChargingRate) */
      chargeRate: 0,
      /* Rate of charge loss when disabled */
      dischargeRate: 9,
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

      const outputPower = reactor.operatingPower * reactor.efficiency;
      reactor.outputPower = lerp(reactor.outputPower, outputPower, dt);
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
          radiator.requestedPower = Math.min(radiator.requestedPower, radiator.maxPower);

          const currentPower = Math.min(radiator.requestedPower, availablePower);
          radiator.currentPower = lerp(radiator.currentPower, currentPower, dt);

          const faultMultiplier = radiator.fault ? 0.5 : 1;
          radiator.efficiency = faultMultiplier * (radiator.currentPower / radiator.maxPower);
          radiator.coolingRate = radiator.efficiency * radiator.maxCoolingRate;
          systemOperatingPower = radiator.currentPower;
        } else if (sys === ShipSystem.SHIELD) {
          if (shield.charging && availablePower > 0.1) {
            const currentPower = Math.min(shield.maxPower, availablePower);
            shield.currentPower = lerp(shield.currentPower, currentPower, dt);
            shield.chargeRate = (shield.currentPower / shield.maxPower) * shield.maxChargeRate;
            shield.strength = clamp(shield.strength + shield.chargeRate * dt, 0, shield.maxStrength);
            systemOperatingPower = shield.currentPower;
          } else if (shield.strength > 0) {
            shield.strength = clamp(shield.strength - shield.dischargeRate * dt, 0, shield.maxStrength);
            shield.currentPower = lerp(shield.currentPower, 0, dt);
            shield.chargeRate = 0;
          }
        } else if (sys === ShipSystem.LIFE_SUPPORT) {
          if (lifeSupport.enabled && availablePower > 0.1) {
            const currentPower = Math.min(lifeSupport.maxPower, availablePower);
            lifeSupport.currentPower = lerp(lifeSupport.currentPower, currentPower, dt);

            const o2ProductionRate =
              (lifeSupport.currentPower / lifeSupport.maxPower) * lifeSupport.maxO2ProductionRate;
            lifeSupport.o2ProductionRate = lerp(lifeSupport.o2ProductionRate, o2ProductionRate, dt);

            systemOperatingPower = lifeSupport.currentPower;
          } else if (lifeSupport.o2ProductionRate > 0) {
            lifeSupport.o2ProductionRate = lerp(lifeSupport.o2ProductionRate, 0, dt);
            lifeSupport.currentPower = lerp(lifeSupport.currentPower, 0, dt);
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
    [ShipEvent.SET_RADIATOR_REQUESTED_POWER]: ({ data, entities }) => {
      for (const ship of entities) {
        const { radiator } = getEntityComponent(ship, shipSystems)!;
        radiator.requestedPower = data as number;
      }
    },
    [ShipEvent.TOGGLE_SHIELD_CHARGE]: ({ entities }) => {
      for (const ship of entities) {
        const { shield } = getEntityComponent(ship, shipSystems)!;
        shield.charging = !shield.charging;
      }
    },
    [ShipEvent.TOGGLE_LIFE_SUPPORT]: ({ entities }) => {
      for (const ship of entities) {
        const { lifeSupport } = getEntityComponent(ship, shipSystems)!;
        lifeSupport.enabled = !lifeSupport.enabled;
      }
    },
  },
});
