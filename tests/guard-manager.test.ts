import { describe, expect, it } from "vitest";
import { RampartGuardManager, type GuardFactory } from "../src/guard-manager.js";
import type { TextGuard } from "../src/transform.js";

function makeGuard(id: string): TextGuard & { id: string } {
  return {
    id,
    async protect(text: string) {
      return { text };
    },
    reveal(text: string) {
      return text;
    },
  };
}

describe("RampartGuardManager", () => {
  it("lazily creates a guard when enabled", async () => {
    const calls: unknown[] = [];
    const factory: GuardFactory = async (options) => {
      calls.push(options);
      return makeGuard("first");
    };
    const manager = new RampartGuardManager({ enabled: true, guardOptions: { device: "cpu" } }, factory);

    expect(manager.status()).toEqual({ enabled: true, ready: false, initializing: false });
    const guard = await manager.getGuard();

    expect(guard).toMatchObject({ id: "first" });
    expect(calls).toEqual([{ device: "cpu" }]);
    expect(manager.status()).toEqual({ enabled: true, ready: true, initializing: false });
  });

  it("does not create a guard while disabled", async () => {
    let calls = 0;
    const manager = new RampartGuardManager({ enabled: false, guardOptions: { device: "cpu" } }, async () => {
      calls += 1;
      return makeGuard("never");
    });

    await expect(manager.getGuard()).resolves.toBeUndefined();
    expect(calls).toBe(0);
    expect(manager.status()).toEqual({ enabled: false, ready: false, initializing: false });
  });

  it("toggles enabled state", async () => {
    let calls = 0;
    const manager = new RampartGuardManager({ enabled: false, guardOptions: { device: "cpu" } }, async () => {
      calls += 1;
      return makeGuard("created");
    });

    manager.setEnabled(true);
    await expect(manager.getGuard()).resolves.toMatchObject({ id: "created" });
    manager.setEnabled(false);

    await expect(manager.getGuard()).resolves.toBeUndefined();
    expect(calls).toBe(1);
    expect(manager.status().enabled).toBe(false);
  });

  it("reset forces a new guard", async () => {
    let calls = 0;
    const manager = new RampartGuardManager({ enabled: true, guardOptions: { device: "cpu" } }, async () => {
      calls += 1;
      return makeGuard(`guard-${calls}`);
    });

    await expect(manager.getGuard()).resolves.toMatchObject({ id: "guard-1" });
    manager.reset();
    await expect(manager.getGuard()).resolves.toMatchObject({ id: "guard-2" });
  });

  it("reuses an in-flight creation", async () => {
    let calls = 0;
    let release!: (guard: TextGuard) => void;
    const pending = new Promise<TextGuard>((resolve) => {
      release = resolve;
    });
    const manager = new RampartGuardManager({ enabled: true, guardOptions: { device: "cpu" } }, async () => {
      calls += 1;
      return pending;
    });

    const first = manager.getGuard();
    const second = manager.getGuard();
    expect(manager.status()).toEqual({ enabled: true, ready: false, initializing: true });
    release(makeGuard("shared"));

    await expect(Promise.all([first, second])).resolves.toEqual([expect.objectContaining({ id: "shared" }), expect.objectContaining({ id: "shared" })]);
    expect(calls).toBe(1);
  });
});
