import type { GuardOptions } from "@nationaldesignstudio/rampart";
import type { TextGuard } from "./transform.js";

export type GuardFactory = (options: GuardOptions) => Promise<TextGuard>;

export interface GuardManagerConfig {
  readonly enabled: boolean;
  readonly guardOptions: GuardOptions;
}

export interface GuardManagerStatus {
  readonly enabled: boolean;
  readonly ready: boolean;
  readonly initializing: boolean;
}

export class RampartGuardManager {
  private enabled: boolean;
  private guard: TextGuard | undefined;
  private pending: Promise<TextGuard> | undefined;

  constructor(
    private readonly config: GuardManagerConfig,
    private readonly factory: GuardFactory,
  ) {
    this.enabled = config.enabled;
  }

  async getGuard(): Promise<TextGuard | undefined> {
    if (!this.enabled) return undefined;
    if (this.guard !== undefined) return this.guard;

    if (this.pending === undefined) {
      this.pending = this.factory(this.config.guardOptions).then((guard) => {
        this.guard = guard;
        this.pending = undefined;
        return guard;
      });
    }

    return this.pending;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  reset(): void {
    this.guard = undefined;
    this.pending = undefined;
  }

  status(): GuardManagerStatus {
    return {
      enabled: this.enabled,
      ready: this.guard !== undefined,
      initializing: this.pending !== undefined,
    };
  }
}
