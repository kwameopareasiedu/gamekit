import { info } from "@/utils";

/**
 * {@link Scene} represents a logical part of your game.
 *
 * This can be a main menu, or a level within your game.
 */
export class Scene {
  readonly label: string;
  state: "new" | "active" | "inactive" | "doomed" | "dead";

  constructor(label: string) {
    this.label = label;
    this.state = "new";
  }

  _start() {
    info(`starting ${this.label} scene`);
    this.state = "active";
    info(`started ${this.label} scene`);
  }

  _update() {}

  _render() {}

  _disposeFrame() {}

  _stop() {
    info(`stopping ${this.label} scene`);
    this.state = "inactive";
    info(`stopped ${this.label} scene`);
  }

  _dispose() {
    info(`disposing ${this.label} scene`);
    this.state = "dead";
    info(`disposed ${this.label} scene`);
  }
}
