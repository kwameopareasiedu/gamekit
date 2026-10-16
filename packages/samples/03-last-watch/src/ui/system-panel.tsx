import { ref, state } from "gamekit-engine/core/ui";
import { SVG } from "gamekit-engine/prefabs/ui";
import { cn } from "gamekit-engine/utils/helpers";
import { ShipSystem } from "@/objects/ship.ts";

interface SystemPanelProps {
  class?: string;
  system: `${ShipSystem}`;
  children: unknown;
  onreorder?: (current: ShipSystem, target: ShipSystem) => void;
}

export function SystemPanel({ class: clazz, system, children, onreorder }: SystemPanelProps) {
  const dragHandle = ref<HTMLButtonElement>();
  const [dragging, setDragging] = state(false);
  const [canReceive, setCanReceive] = state(false);

  const draggable = system !== ShipSystem.REACTOR;
  const droppable = system !== ShipSystem.REACTOR;

  function handleDragStart(e: DragEvent) {
    if (!dragging) return e.preventDefault();
    e.dataTransfer?.setData("sys", system);
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    setCanReceive(true);
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    setCanReceive(false);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setCanReceive(false);

    if (e.dataTransfer) {
      const targetSystem = e.dataTransfer.getData("sys") as ShipSystem;

      if (targetSystem && onreorder) {
        onreorder(system as ShipSystem, targetSystem);
      }
    }
  }

  return (
    <div
      class={cn(
        "relative flex flex-col gap-4 p-4 min-w-72",
        canReceive && "animate-[pulse_0.5s_ease-in-out_infinite]",
        clazz,
      )}
      draggable={draggable && dragging}
      ondragstart={handleDragStart}
      ondragover={droppable && !dragging ? handleDragOver : undefined}
      ondragleave={droppable && !dragging ? handleDragLeave : undefined}
      ondrop={droppable && !dragging ? handleDrop : undefined}>
      <p class="absolute left-1/2 top-0 -translate-1/2 text-center font-bold! bg-black px-1">{system.toUpperCase()}</p>

      {draggable && (
        <button
          ref={dragHandle}
          class="absolute z-1 -top-3 left-4 text-white size-5 hover:cursor-grabbing"
          onmousedown={() => setDragging(true)}
          onmouseup={() => setDragging(false)}
          onmouseleave={() => setDragging(false)}>
          <SVG path="drag.svg" class="size-full" />
        </button>
      )}

      {children}
    </div>
  );
}
