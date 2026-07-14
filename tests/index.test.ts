import { describe, expect, it, vi } from "vitest";
import { registerRampartExtension } from "../src/index.js";
import type { TextGuard } from "../src/transform.js";

function fakeGuard(): TextGuard {
  return {
    async protect(text: string) {
      return { text: text.replaceAll("Alice", "[GIVEN_NAME_1]").replaceAll("123-45-6789", "[SSN_1]") };
    },
    reveal(text: string) {
      return text.replaceAll("[GIVEN_NAME_1]", "Alice").replaceAll("[SSN_1]", "123-45-6789");
    },
  };
}

function fakePi() {
  const handlers = new Map<string, Function>();
  const commands = new Map<string, { handler: Function }>();
  return {
    handlers,
    commands,
    pi: {
      on: vi.fn((name: string, handler: Function) => handlers.set(name, handler)),
      registerCommand: vi.fn((name: string, command: { handler: Function }) => commands.set(name, command)),
    },
  };
}

function fakeCtx() {
  return {
    ui: {
      notify: vi.fn(),
      setStatus: vi.fn(),
    },
  };
}

describe("registerRampartExtension", () => {
  it("registers Pi hooks and commands", () => {
    const { pi, handlers, commands } = fakePi();

    registerRampartExtension(pi, { env: {}, createGuard: async () => fakeGuard() });

    expect([...handlers.keys()].sort()).toEqual(["context", "message_end", "session_start", "tool_call"]);
    expect([...commands.keys()].sort()).toEqual(["rampart-clean-cache", "rampart-reset", "rampart-status", "rampart-toggle"]);
  });

  it("masks context messages before provider calls", async () => {
    const { pi, handlers } = fakePi();
    registerRampartExtension(pi, { env: {}, createGuard: async () => fakeGuard() });

    const result = await handlers.get("context")?.({ messages: [{ role: "user", content: "Alice 123-45-6789" }] }, fakeCtx());

    expect(result).toEqual({ messages: [{ role: "user", content: "[GIVEN_NAME_1] [SSN_1]" }] });
  });

  it("reveals finalized assistant messages", async () => {
    const { pi, handlers } = fakePi();
    registerRampartExtension(pi, { env: {}, createGuard: async () => fakeGuard() });

    const result = await handlers.get("message_end")?.(
      { message: { role: "assistant", content: [{ type: "text", text: "Hi [GIVEN_NAME_1]" }] } },
      fakeCtx(),
    );

    expect(result).toEqual({ message: { role: "assistant", content: [{ type: "text", text: "Hi Alice" }] } });
  });

  it("reveals tool call input before local execution", async () => {
    const { pi, handlers } = fakePi();
    registerRampartExtension(pi, { env: {}, createGuard: async () => fakeGuard() });
    const event = { input: { command: "echo [GIVEN_NAME_1]" } };

    await handlers.get("tool_call")?.(event, fakeCtx());

    expect(event.input).toEqual({ command: "echo Alice" });
  });

  it("can toggle masking off", async () => {
    const { pi, handlers, commands } = fakePi();
    registerRampartExtension(pi, { env: {}, createGuard: async () => fakeGuard() });
    const ctx = fakeCtx();

    await commands.get("rampart-toggle")?.handler("off", ctx);
    const result = await handlers.get("context")?.({ messages: [{ role: "user", content: "Alice" }] }, ctx);

    expect(result).toBeUndefined();
    expect(ctx.ui.setStatus).toHaveBeenCalledWith("rampart", "rampart:off");
  });

  it("configures an extension-owned Transformers cache directory", () => {
    const { pi } = fakePi();
    const transformersEnv = { cacheDir: undefined as string | undefined, useFSCache: false };

    registerRampartExtension(pi, {
      env: {},
      createGuard: async () => fakeGuard(),
      transformersEnv,
      cacheDir: "/tmp/pi-rampart-cache",
    });

    expect(transformersEnv).toEqual({ cacheDir: "/tmp/pi-rampart-cache", useFSCache: true });
  });

  it("cleans the configured cache directory on command", async () => {
    const { pi, commands } = fakePi();
    const removeCacheDir = vi.fn(async () => undefined);
    const ctx = fakeCtx();

    registerRampartExtension(pi, {
      env: {},
      createGuard: async () => fakeGuard(),
      cacheDir: "/tmp/pi-rampart-cache",
      removeCacheDir,
    });

    await commands.get("rampart-clean-cache")?.handler("", ctx);

    expect(removeCacheDir).toHaveBeenCalledWith("/tmp/pi-rampart-cache");
    expect(ctx.ui.notify).toHaveBeenCalledWith("Removed Rampart model cache at /tmp/pi-rampart-cache.", "info");
  });
});
