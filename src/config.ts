import type { GuardOptions, PiiLabel } from "@nationaldesignstudio/rampart";

export interface RampartExtensionConfig {
  readonly enabled: boolean;
  readonly guardOptions: GuardOptions;
}

type Env = Record<string, string | undefined>;

function isFalseLike(value: string | undefined): boolean {
  if (value === undefined) return false;
  return ["false", "0", "no", "off"].includes(value.trim().toLowerCase());
}

function isTrueLike(value: string | undefined): boolean {
  if (value === undefined) return false;
  return ["true", "1", "yes", "on"].includes(value.trim().toLowerCase());
}

function parseNumber(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseKeepLabels(value: string | undefined): PiiLabel[] | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const labels = value
    .split(",")
    .map((label) => label.trim())
    .filter((label) => label.length > 0) as PiiLabel[];
  return labels.length > 0 ? labels : undefined;
}

export function readConfig(env: Env = process.env): RampartExtensionConfig {
  const guardOptions: GuardOptions = { device: "cpu" };

  if (isTrueLike(env.PI_RAMPART_HEURISTICS_ONLY)) {
    guardOptions.heuristicsOnly = true;
  }

  if (env.PI_RAMPART_MODEL !== undefined && env.PI_RAMPART_MODEL.trim() !== "") {
    guardOptions.model = env.PI_RAMPART_MODEL.trim();
  }

  const minScore = parseNumber(env.PI_RAMPART_MIN_SCORE);
  if (minScore !== undefined) {
    guardOptions.minScore = minScore;
  }

  const keepLabels = parseKeepLabels(env.PI_RAMPART_KEEP_LABELS);
  if (keepLabels !== undefined) {
    guardOptions.keepLabels = keepLabels;
  }

  return {
    enabled: !isFalseLike(env.PI_RAMPART_ENABLED),
    guardOptions,
  };
}
