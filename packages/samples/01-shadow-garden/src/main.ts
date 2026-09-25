import { init } from "gamekit-engine/core/app";
import { createScene } from "gamekit-engine/core/scene";
import { createSystem } from "gamekit-engine/core/system";
import { spriteRenderer } from "gamekit-engine/prefabs/system";
import {
  activateShader,
  loadShader,
  setClearColor,
  setShaderUniform,
} from "gamekit-engine/core/renderer";
import { resolutions } from "gamekit-engine/core/settings";
import { playerMovement } from "@/ecs/systems/player-movement.ts";
import { enemySpawner } from "@/ecs/systems/enemy-spawner.ts";
import { enemyPlayerTracking } from "@/ecs/systems/enemy-player-tracker.ts";
import { enemyDestroyer } from "@/ecs/systems/enemy-destroyer.ts";
import { cameraPlayerTracking } from "@/ecs/systems/camera-player-tracking.ts";
import { safeZoneTeleporter } from "@/ecs/systems/safe-zone-teleporter.ts";
import { groundTile } from "@/ecs/entities/ground-tile.ts";
import { safeZone } from "@/ecs/entities/safe-zone.ts";
import { player } from "@/ecs/entities/player.ts";
import { collisionDetector } from "@/ecs/systems/collision-detector.ts";
import { playerHealthUpdater } from "@/ecs/systems/player-health-updater.ts";

const vignetteShader = `#version 300 es
precision highp float;

in vec2 f_uv;

out vec4 color;

uniform sampler2D u_tex;
uniform float alpha;

float inner_radius = 0.0;
float outer_radius = 0.6;

void main() {
  float x = abs(f_uv.x - 0.5) * 1.0;
  float y = abs(f_uv.y - 0.5) * 1.0;
  float q = (1.0 - sqrt(x * x + y * y) / outer_radius) / (1.0 - inner_radius);
  color = texture(u_tex, f_uv) * vec4(1, 1, 1, q * alpha);
}`;

export default async function () {
  await init({
    resolution: resolutions.vga,
    initialScene: createScene({
      id: "test",
      assets: [
        { path: "grass-tile-set.png", category: "image" },
        { path: "prop-tile.png", category: "image" },
        { path: "player.png", category: "image" },
        { path: "zombie.png", category: "image" },
      ],
      entities: {
        center: groundTile({ pos: [0, 0], crop: [128, 0, 32, 32] }),
        left: groundTile({ pos: [-256, 0], crop: [160, 0, 32, 32] }),
        right: groundTile({ pos: [256, 0], crop: [0, 0, 32, 32] }),
        topCenter: groundTile({ pos: [0, 256], crop: [128, 0, 32, 32] }),
        topLeft: groundTile({ pos: [-256, 256], crop: [0, 0, 32, 32] }),
        topRight: groundTile({ pos: [256, 256], crop: [160, 0, 32, 32] }),
        bottomCenter: groundTile({ pos: [0, -256], crop: [128, 0, 32, 32] }),
        bottomLeft: groundTile({ pos: [-256, -256], crop: [160, 0, 32, 32] }),
        bottomRight: groundTile({ pos: [256, -256], crop: [64, 0, 32, 32] }),
        safeZone: safeZone(),
        player: player({ speed: 250 }),
      },
      systems: [
        createSystem({
          id: "first-system",
          start() {
            setClearColor("#030707");
            loadShader("vignette", vignetteShader);
            activateShader("vignette");
            setShaderUniform("alpha", "float", 5);
          },
        }),
        spriteRenderer,
        playerMovement,
        enemySpawner,
        enemyPlayerTracking,
        enemyDestroyer,
        cameraPlayerTracking,
        safeZoneTeleporter,
        collisionDetector,
        playerHealthUpdater,
      ],
    }),
  });
}
