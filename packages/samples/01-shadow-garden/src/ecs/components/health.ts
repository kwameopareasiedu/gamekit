import { createComponentFactory } from "gamekit-engine/core/component";

export const health = createComponentFactory("health", (args: { val: number }) => ({
  val: args.val ?? 100,
}));
