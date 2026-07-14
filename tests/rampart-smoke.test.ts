import { describe, expect, it } from "vitest";
import { createGuard } from "@nationaldesignstudio/rampart";

describe("Rampart heuristics smoke path", () => {
  it("masks obvious PII and reveals known placeholders", async () => {
    const guard = await createGuard({ heuristicsOnly: true, device: "cpu" });

    const safe = await guard.protect("Email alice@example.com and SSN 472-81-0094.");

    expect(safe.text).not.toContain("alice@example.com");
    expect(safe.text).not.toContain("472-81-0094");
    expect(safe.placeholders.length).toBeGreaterThanOrEqual(2);

    const revealed = guard.reveal(`Saved ${safe.placeholders.join(" and ")}.`);
    expect(revealed).toContain("alice@example.com");
    expect(revealed).toContain("472-81-0094");
  });
});
