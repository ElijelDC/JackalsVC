import { describe, expect, it } from "vitest";
import { isChristmasTrainingBreak } from "@/lib/club-training-breaks";

describe("isChristmasTrainingBreak", () => {
  it("includes 22 December 2026 and 3 January 2027", () => {
    expect(isChristmasTrainingBreak(new Date("2026-12-22T19:00:00.000Z"))).toBe(
      true,
    );
    expect(isChristmasTrainingBreak(new Date("2027-01-03T12:00:00.000Z"))).toBe(
      true,
    );
  });

  it("leaves 21 December 2026 and 4 January 2027 as training days", () => {
    expect(isChristmasTrainingBreak(new Date("2026-12-21T19:00:00.000Z"))).toBe(
      false,
    );
    expect(isChristmasTrainingBreak(new Date("2027-01-04T19:00:00.000Z"))).toBe(
      false,
    );
  });
});
