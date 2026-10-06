import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { resolutions } from "gamekit-engine/core/settings";
import { backgroundManager } from "@/ecs/systems/background-manager.ts";
import { player } from "@/ecs/entities/player.ts";
import { playerDriver } from "@/ecs/systems/player-driver.ts";
import { spaceAmbience } from "@/ecs/entities/space-ambience.ts";
import { createProbe } from "@/ecs/entities/probe.ts";
import { randInt } from "gamekit-engine/utils/math";
import { debug } from "gamekit-engine/utils/helpers";

//console.log(
//  <div className="stack">
//    <img src="" alt="" />
//
//    <div className="align">
//      <p>Hello</p>
//
//      <button className="" onClick={() => {}}>
//        Start
//      </button>
//
//      <button className="" onClick={() => {}}>
//        Options
//      </button>
//
//      <hr />
//    </div>
//
//    <div className="align">
//      <p>World</p>
//
//      <button className="" onClick={() => {}}>
//        Start
//      </button>
//
//      <button className="" onClick={() => {}}>
//        Options
//      </button>
//
//      <hr />
//    </div>
//  </div>,
//);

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
              debug("probe", x, y);

              return { ...probes, [id]: createProbe({ pos: [x, y], audio }) };
            },
            {} as Record<string, object>,
          ),
      },
      systems: [backgroundManager, playerDriver],
//      ui: createUI({
//        createState() {
//          return {
//            health: 100,
//            armor: 100,
//          };
//        },
//        builder: (state) => {
//          return (
//            <div className="stack">
//              <img src="" alt="" />
//
//              <div className="align">
//                <p>{state.health}</p>
//
//                <button className="" onClick={() => {}}>
//                  Start
//                </button>
//
//                <button className="" onClick={() => {}}>
//                  Options
//                </button>
//
//                <hr />
//              </div>
//
//              <div className="align">
//                <p>{state.armor}</p>
//
//                <button className="" onClick={() => {}}>
//                  Start
//                </button>
//
//                <button className="" onClick={() => {}}>
//                  Options
//                </button>
//
//                <hr />
//              </div>
//            </div>
//          );
//        },
//      }),
    }),
  });
}
