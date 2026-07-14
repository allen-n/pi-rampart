import { createGuard as createRampartGuard, type GuardOptions } from "@nationaldesignstudio/rampart";
import { env as defaultTransformersEnv } from "@huggingface/transformers";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { configureTransformersCache, defaultCacheDir, removeCacheDir as defaultRemoveCacheDir } from "./cache.js";
import { readConfig, type RampartExtensionConfig } from "./config.js";
import { RampartGuardManager, type GuardFactory } from "./guard-manager.js";
import { hasImageContent, maskMessages, revealAssistantMessage, revealValue, type TextGuard } from "./transform.js";

interface UiLike {
  notify?: (message: string, level?: "info" | "warning" | "error") => void;
  setStatus?: (key: string, value: string | undefined) => void;
}

interface CtxLike {
  ui?: UiLike;
}

interface PiLike {
  on(name: string, handler: (event: any, ctx: any) => unknown): void;
  registerCommand(name: string, command: { description: string; handler: (args: string, ctx: any) => Promise<void> }): void;
}

export interface RampartExtensionDeps {
  readonly env?: Record<string, string | undefined>;
  readonly createGuard?: GuardFactory;
  readonly transformersEnv?: { cacheDir: string | null | undefined; useFSCache: boolean };
  readonly cacheDir?: string;
  readonly removeCacheDir?: (cacheDir: string) => Promise<void>;
}

function statusText(config: ReturnType<RampartGuardManager["status"]>): string {
  if (!config.enabled) return "rampart:off";
  if (config.ready) return "rampart:on";
  if (config.initializing) return "rampart:loading";
  return "rampart:ready";
}

function setStatus(ctx: CtxLike, manager: RampartGuardManager): void {
  ctx.ui?.setStatus?.("rampart", statusText(manager.status()));
}

function notify(ctx: CtxLike, message: string, level: "info" | "warning" | "error" = "info"): void {
  ctx.ui?.notify?.(message, level);
}

async function defaultCreateGuard(options: GuardOptions): Promise<TextGuard> {
  return createRampartGuard(options);
}

function createWithDefaults(config: RampartExtensionConfig, factory: GuardFactory): RampartGuardManager {
  return new RampartGuardManager(config, factory);
}

export function registerRampartExtension(pi: PiLike, deps: RampartExtensionDeps = {}): void {
  const config = readConfig(deps.env ?? process.env);
  const cacheDir = deps.cacheDir ?? defaultCacheDir();
  configureTransformersCache(deps.transformersEnv ?? defaultTransformersEnv, cacheDir);
  const removeCacheDir = deps.removeCacheDir ?? defaultRemoveCacheDir;
  const manager = createWithDefaults(config, deps.createGuard ?? defaultCreateGuard);
  let warnedAboutImages = false;

  pi.on("session_start", (_event, ctx: CtxLike) => {
    manager.reset();
    setStatus(ctx, manager);
  });

  pi.on("context", async (event: { messages: readonly unknown[] }, ctx: CtxLike) => {
    const guard = await manager.getGuard();
    setStatus(ctx, manager);
    if (guard === undefined) return undefined;

    if (!warnedAboutImages && hasImageContent(event.messages)) {
      warnedAboutImages = true;
      notify(ctx, "Rampart masks text only; image content is sent unchanged.", "warning");
    }

    try {
      return { messages: await maskMessages(event.messages, guard) };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      notify(ctx, `Rampart masking failed; withholding provider context. ${message}`, "error");
      return { messages: [{ role: "user", content: "[Rampart masking failed: message withheld]" }] };
    }
  });

  pi.on("message_end", async (event: { message: { role?: unknown } }, ctx: CtxLike) => {
    const guard = await manager.getGuard();
    setStatus(ctx, manager);
    if (guard === undefined || event.message.role !== "assistant") return undefined;

    return { message: revealAssistantMessage(event.message, guard) };
  });

  pi.on("tool_call", async (event: { input: unknown }, ctx: CtxLike) => {
    const guard = await manager.getGuard();
    setStatus(ctx, manager);
    if (guard === undefined) return undefined;

    event.input = revealValue(event.input, guard);
    return undefined;
  });

  pi.registerCommand("rampart-status", {
    description: "Show Rampart masking status",
    handler: async (_args: string, ctx: CtxLike) => {
      const status = manager.status();
      setStatus(ctx, manager);
      notify(ctx, `Rampart ${status.enabled ? "enabled" : "disabled"}; ready=${status.ready}; initializing=${status.initializing}.`);
    },
  });

  pi.registerCommand("rampart-toggle", {
    description: "Toggle Rampart masking, or pass 'on'/'off'",
    handler: async (args: string, ctx: CtxLike) => {
      const normalized = args.trim().toLowerCase();
      const current = manager.status().enabled;
      const next = normalized === "on" ? true : normalized === "off" ? false : !current;
      manager.setEnabled(next);
      setStatus(ctx, manager);
      notify(ctx, `Rampart masking ${next ? "enabled" : "disabled"}.`);
    },
  });

  pi.registerCommand("rampart-reset", {
    description: "Reset Rampart placeholder state for the current session",
    handler: async (_args: string, ctx: CtxLike) => {
      manager.reset();
      setStatus(ctx, manager);
      notify(ctx, "Rampart placeholder state reset.");
    },
  });

  pi.registerCommand("rampart-clean-cache", {
    description: "Remove Rampart's extension-owned Hugging Face model cache",
    handler: async (_args: string, ctx: CtxLike) => {
      manager.reset();
      await removeCacheDir(cacheDir);
      setStatus(ctx, manager);
      notify(ctx, `Removed Rampart model cache at ${cacheDir}.`);
    },
  });
}

export default function rampartExtension(pi: ExtensionAPI): void {
  registerRampartExtension(pi);
}
