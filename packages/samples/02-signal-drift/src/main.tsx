import { init, quit } from "gamekit-engine/core/app";
import { createScene, getUiState } from "gamekit-engine/core/scene";
import { resolutions } from "gamekit-engine/core/settings";
import { backgroundManager } from "@/ecs/systems/background-manager.ts";
import { player } from "@/ecs/entities/player.ts";
import { playerDriver } from "@/ecs/systems/player-driver.ts";
import { spaceAmbience } from "@/ecs/entities/space-ambience.ts";
import { createProbe } from "@/ecs/entities/probe.ts";
import { randInt } from "gamekit-engine/utils/math";
import { createUI } from "gamekit-engine/core/ui";
import { getAssetUrl } from "gamekit-engine/core/assets";

export default async function () {
  await init({
    resolution: resolutions.hd,
    initialScene: createScene({
      id: "first-scene",
      assets: [
        { src: "nebula.png", type: "image" },
        { src: "frigate.png", type: "image" },
        { src: "diamond.png", type: "image" },
        { src: "space-ambience.mp3", type: "audio" },
        { src: "probe00.mp3", type: "audio" },
        { src: "probe01.mp3", type: "audio" },
      ],
      entities: {
        ambience: spaceAmbience,
        player: player,
        ...Array(100)
          .fill(null)
          .reduce(
            (probes) => {
              const id = `probe-${Math.random().toString().split(".")[1]}`;
              const [resX, resY] = resolutions.hd;
              const x = randInt(-10 * resX, 10 * resX);
              const y = randInt(-10 * resY, 10 * resY);
              const audio = Math.random() < 0.5 ? "distress" : "info";

              return { ...probes, [id]: createProbe({ pos: [x, y], audio }) };
            },
            {} as Record<string, object>,
          ),
      },
      systems: [backgroundManager, playerDriver],
      ui: createUI({
        createState() {
          return {
            health: 100,
            armor: 100,
            entities: 0,
          };
        },
        build({ state }) {
          return (
            <div class="**:text-pink-500 size-full flex items-center justify-center">
              <img src={getAssetUrl("frigate.png")} alt="Frigate" />

              <span class="text-green-400! font-bold">Hello World</span>

              <div id="mama1" class="align">
                <p>Health: {state.health}</p>
                <p>Armory: {state.armor}</p>
                <p>Entities: {state.entities}</p>

                <ActionPanel />

                <input key="name-input" type="text" class="form-control" />

                <button key="btn-1" type="button" onclick={quit}>
                  {/*<button key="btn-1" type="button" class="btn btn-primary" onclick={() => state.health++}>*/}
                  Quit
                </button>
              </div>
            </div>
          );
        },
        react({ state, events }) {
          const newEntityEvents = events["gamekit::add-entity"];

          if (newEntityEvents) state.entities += newEntityEvents.length;
        },
      }),
    }),
  });
}

function ActionPanel() {
  const state = getUiState()!;

  return (
    <div id="action">
      <button
        key="btn-1"
        type="button"
        class="btn btn-primary btn-sm"
        onclick={() => state.health++}>
        +HP
      </button>
    </div>
  );
}
