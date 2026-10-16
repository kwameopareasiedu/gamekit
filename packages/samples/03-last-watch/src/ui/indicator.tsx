import { SVG } from "gamekit-engine/prefabs/ui";
import { cn } from "gamekit-engine/utils/helpers";

interface IndicatorProps {
  label: string;
  icon: string;
  enabled?: boolean;
  class?: string;
}

export function Indicator({ icon, label, enabled, class: clazz }: IndicatorProps) {
  return (
    <div class="flex flex-col items-center gap-1.5">
      <SVG
        path={icon}
        class={cn("size-5 grayscale opacity-15", clazz, enabled && "[--animation-duration:5s] animate-blink")}
      />
      <span class={cn("font-mono text-[0.65em] uppercase font-thin grayscale", !enabled && "opacity-15")}>{label}</span>
    </div>
  );
}
