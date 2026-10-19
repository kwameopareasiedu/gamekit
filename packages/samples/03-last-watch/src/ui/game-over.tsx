import { GameOverReason } from "@/objects/ship.ts";

interface GameOverProps {
  reason: GameOverReason;
}

export function GameOver({ reason }: GameOverProps) {
  return (
    <div class="fixed z-100 top-0 left-0 w-screen h-screen bg-black/30 flex flex-col gap-2 items-center justify-center">
      <h1 class="text-white text-5xl font-black text-shadow-lg text-shadow-orange-300 uppercase">Game Over</h1>
      {reason === GameOverReason.SHIP_DESTROYED && <p class="text-center text-white">Ship was destroyed</p>}
      {reason === GameOverReason.CREW_SUFFOCATED && <p class="text-center text-white">The crew suffocated to death</p>}
    </div>
  );
}
