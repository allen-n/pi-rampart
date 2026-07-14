import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { configureTransformersCache, removeCacheDir } from "../src/cache.js";

describe("cache management", () => {
  it("configures Transformers.js to use the extension-owned cache dir", () => {
    const env = { cacheDir: undefined as string | undefined, useFSCache: false };

    configureTransformersCache(env, "/tmp/pi-rampart-cache");

    expect(env.cacheDir).toBe("/tmp/pi-rampart-cache");
    expect(env.useFSCache).toBe(true);
  });

  it("removes the configured cache directory", async () => {
    const dir = await mkdtemp(join(tmpdir(), "pi-rampart-cache-test-"));
    await writeFile(join(dir, "model.bin"), "cached");

    await removeCacheDir(dir);

    await expect(stat(dir)).rejects.toThrow();
  });

  it("ignores missing cache directories", async () => {
    await expect(removeCacheDir(join(tmpdir(), "pi-rampart-cache-missing"))).resolves.toBeUndefined();
  });
});
