import { describe, expect, it } from "vitest";
import {
  hasImageContent,
  maskMessages,
  maskValue,
  revealAssistantMessage,
  revealValue,
  type TextGuard,
} from "../src/transform.js";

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

describe("maskValue", () => {
  it("masks strings through the guard", async () => {
    await expect(maskValue("Alice has SSN 123-45-6789", fakeGuard())).resolves.toBe(
      "[GIVEN_NAME_1] has SSN [SSN_1]",
    );
  });

  it("recursively masks nested arrays and objects", async () => {
    const input = { a: "Alice", b: ["ok", { c: "123-45-6789" }], d: 7, e: false };

    await expect(maskValue(input, fakeGuard())).resolves.toEqual({
      a: "[GIVEN_NAME_1]",
      b: ["ok", { c: "[SSN_1]" }],
      d: 7,
      e: false,
    });
  });

  it("preserves image blocks without transforming base64 data", async () => {
    const input = { type: "image", data: "Alice", mimeType: "image/png" };

    await expect(maskValue(input, fakeGuard())).resolves.toEqual(input);
  });
});

describe("revealValue", () => {
  it("recursively reveals placeholder strings", () => {
    expect(revealValue({ text: "Hi [GIVEN_NAME_1]", args: ["[SSN_1]"] }, fakeGuard())).toEqual({
      text: "Hi Alice",
      args: ["123-45-6789"],
    });
  });
});

describe("maskMessages", () => {
  it("masks Pi-like text blocks and tool call arguments", async () => {
    const messages = [
      {
        role: "user",
        content: [
          { type: "text", text: "Alice" },
          { type: "image", data: "Alice", mimeType: "image/png" },
        ],
      },
      {
        role: "assistant",
        content: [{ type: "toolCall", name: "write", arguments: { content: "123-45-6789" } }],
      },
    ];

    await expect(maskMessages(messages, fakeGuard())).resolves.toEqual([
      {
        role: "user",
        content: [
          { type: "text", text: "[GIVEN_NAME_1]" },
          { type: "image", data: "Alice", mimeType: "image/png" },
        ],
      },
      {
        role: "assistant",
        content: [{ type: "toolCall", name: "write", arguments: { content: "[SSN_1]" } }],
      },
    ]);
  });
});

describe("revealAssistantMessage", () => {
  it("reveals assistant messages", () => {
    const message = { role: "assistant", content: [{ type: "text", text: "Hi [GIVEN_NAME_1]" }] };

    expect(revealAssistantMessage(message, fakeGuard())).toEqual({
      role: "assistant",
      content: [{ type: "text", text: "Hi Alice" }],
    });
  });

  it("leaves non-assistant messages unchanged", () => {
    const message = { role: "user", content: "Hi [GIVEN_NAME_1]" };

    expect(revealAssistantMessage(message, fakeGuard())).toBe(message);
  });
});

describe("hasImageContent", () => {
  it("detects nested image blocks", () => {
    expect(hasImageContent([{ type: "text", text: "x" }, { type: "image", data: "abc" }])).toBe(true);
  });

  it("returns false when no image blocks exist", () => {
    expect(hasImageContent({ content: [{ type: "text", text: "x" }] })).toBe(false);
  });
});
