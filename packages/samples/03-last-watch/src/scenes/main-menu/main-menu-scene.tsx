import { loadScene } from "gamekit-engine/core/app";
import { getAssetUrl } from "gamekit-engine/core/assets";
import { createScene } from "gamekit-engine/core/scene";
import { createUI, state } from "gamekit-engine/core/ui";
import { cn } from "gamekit-engine/utils/helpers";
import { createCinematicIntroScene } from "@/scenes/cinematic-intro/cinematic-intro-scene.tsx";

export function createMainMenuScene() {
  return createScene({
    id: "main-menu",
    assets: [{ src: "main-menu-backdrop.png", type: "image" }],
    entities: {},
    systems: [],
    ui: createUI({
      get() {
        return <MainMenu />;
      },
    }),
  });
}

function MainMenu() {
  const [action, setAction] = state<string>("");

  function handleAction(userAction: string) {
    setAction(userAction);
  }

  function handleAnimationEnd(ev: AnimationEvent) {
    if (ev.animationName === "fade-out") {
      switch (action) {
        case "play":
          loadScene(createCinematicIntroScene());
          break;
        // TODO: Rest of menu items
      }
    }
  }

  return (
    <div
      class={cn(
        "fixed top-0 left-0 size-full flex flex-col items-center justify-center gap-4 opacity-0 text-white",
        !action ? "animate-[fade-in_1s_ease-in_forwards]" : "animate-[fade-out_1s_ease-in_forwards]",
      )}
      onanimationend={handleAnimationEnd}>
      <div class="absolute left-0 top-0 size-full -z-2">
        <img src={getAssetUrl("main-menu-backdrop.png")} class="size-full object-cover" alt="backdrop" />
      </div>

      <div class="absolute left-0 top-0 size-full -z-1 shadow-[0_0_200px_black_inset]" />
      <div class="absolute left-0 top-0 size-full -z-1 shadow-[0_0_200px_black_inset]" />
      <div class="absolute left-0 top-0 size-full -z-1 shadow-[0_0_200px_black_inset]" />

      <h1 class="text-5xl font-bold uppercase font-space-age">Last Watch</h1>

      <button class="w-full max-w-40 menu-btn" onclick={() => handleAction("play")} disabled={!!action}>
        Play
      </button>

      <button class="w-full max-w-40 menu-btn" onclick={() => handleAction("about")} disabled={!!action}>
        About
      </button>

      {/*<p class="absolute bottom-0 left-1/2 -translate-x-1/2 z-0 font-mono text-xs p-4">Kwame Opare Asiedu</p>*/}
    </div>
  );
}
