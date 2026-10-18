import { getUiState } from "gamekit-engine/core/scene";
import { UIState } from "@/ui/common.ts";

const lowO2Percent = 0.15;

export function SuffocationEffect() {
  const { ship } = getUiState<UIState>();
  const o2Level = ship.lifeSupport.currentO2Level;
  const maxO2Level = ship.lifeSupport.maxO2Level;
  const o2Percent = o2Level / maxO2Level;
  const effectStrength = Math.max(0, (lowO2Percent - o2Percent) / lowO2Percent);

  return (
    <div
      class="fixed top-0 left-0 w-screen h-screen z-50"
      style={{
        backdropFilter: `blur(${(5 * effectStrength).toFixed(2)}px) brightness(${(1 - 0.5 * effectStrength).toFixed(2)})`,
        boxShadow: `0 0 ${(200 * effectStrength).toFixed(2)}px rgba(64, 0, 0, 255) inset`,
        pointerEvents: effectStrength < 1 ? "none" : "all",
      }}
    />
  );
}
