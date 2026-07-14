export interface TextGuard {
  protect(text: string): Promise<{ readonly text: string }>;
  reveal(text: string): string;
}

type JsonishObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is JsonishObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isImageBlock(value: unknown): boolean {
  return isPlainObject(value) && value.type === "image";
}

export async function maskValue<T>(value: T, guard: TextGuard): Promise<T> {
  if (typeof value === "string") {
    return (await guard.protect(value)).text as T;
  }

  if (Array.isArray(value)) {
    const masked = [];
    for (const item of value) {
      masked.push(await maskValue(item, guard));
    }
    return masked as T;
  }

  if (isImageBlock(value)) {
    return value;
  }

  if (isPlainObject(value)) {
    const masked: JsonishObject = {};
    for (const [key, item] of Object.entries(value)) {
      masked[key] = await maskValue(item, guard);
    }
    return masked as T;
  }

  return value;
}

export function revealValue<T>(value: T, guard: TextGuard): T {
  if (typeof value === "string") {
    return guard.reveal(value) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => revealValue(item, guard)) as T;
  }

  if (isImageBlock(value)) {
    return value;
  }

  if (isPlainObject(value)) {
    const revealed: JsonishObject = {};
    for (const [key, item] of Object.entries(value)) {
      revealed[key] = revealValue(item, guard);
    }
    return revealed as T;
  }

  return value;
}

export async function maskMessages<T>(messages: readonly T[], guard: TextGuard): Promise<T[]> {
  const masked: T[] = [];
  for (const message of messages) {
    masked.push(await maskValue(message, guard));
  }
  return masked;
}

export function revealAssistantMessage<T extends { role?: unknown }>(message: T, guard: TextGuard): T {
  if (message.role !== "assistant") return message;
  return revealValue(message, guard);
}

export function hasImageContent(value: unknown): boolean {
  if (isImageBlock(value)) return true;

  if (Array.isArray(value)) {
    return value.some((item) => hasImageContent(item));
  }

  if (isPlainObject(value)) {
    return Object.values(value).some((item) => hasImageContent(item));
  }

  return false;
}
