import { rm } from "node:fs/promises";
import { join } from "node:path";
import { getAgentDir } from "@earendil-works/pi-coding-agent";

interface TransformersEnvLike {
  cacheDir: string | null | undefined;
  useFSCache: boolean;
}

export function defaultCacheDir(): string {
  return join(getAgentDir(), "rampart-cache");
}

export function configureTransformersCache(env: TransformersEnvLike, cacheDir: string): void {
  env.cacheDir = cacheDir;
  env.useFSCache = true;
}

export async function removeCacheDir(cacheDir: string): Promise<void> {
  await rm(cacheDir, { recursive: true, force: true });
}
