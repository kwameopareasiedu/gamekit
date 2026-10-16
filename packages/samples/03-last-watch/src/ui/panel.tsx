import { cn } from "gamekit-engine/utils/helpers";

interface PanelProps {
  class?: string;
  label: string;
  children: unknown;
}

export function Panel({ label, class: clazz, children }: PanelProps) {
  return (
    <div class={cn("relative flex flex-col gap-4 p-4", clazz)}>
      <p class="absolute left-1/2 top-0 -translate-1/2 text-center font-bold! bg-black px-1">{label}</p>

      {children}
    </div>
  );
}
