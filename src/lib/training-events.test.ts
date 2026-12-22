import { describe, expect, it } from "vitest";
import { buildTrainingOccurrences } from "@/lib/training-events";
import type { TrainingSession } from "@/generated/prisma/client";

function weeklySession(
  overrides: Partial<TrainingSession> = {},
): TrainingSession {
  return {
    id: "session-1",
    category: "WEEKLY",
    trainingTeamKey: "DIV2_MENS",
    title: "D2M Training",
    dayOfWeek: 2,
    startTime: "19:00",
    endTime: "21:00",
    location: "Meakstown",
    level: "",
    coach: null,
    description: null,
    recurring: true,
    recurrenceWeeks: 1,
    recurringFrom: new Date("2026-08-01T00:00:00.000Z"),
    recurringTo: new Date("2026-08-31T23:59:59.999Z"),
    sessionDate: null,
    attendanceUrl: null,
    paymentUrl: null,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("buildTrainingOccurrences", () => {
  it("stores summer Ireland wall times as correct UTC instants", () => {
    const occurrences = buildTrainingOccurrences(weeklySession());
    const first = occurrences[0];

    expect(first).toBeDefined();
    expect(first!.startDate.toISOString()).toBe("2026-08-04T18:00:00.000Z");
    expect(first!.endDate.toISOString()).toBe("2026-08-04T20:00:00.000Z");
  });

  it("drops every weekly training from 22 Dec 2026 through 3 Jan 2027", () => {
    const occurrences = buildTrainingOccurrences(
      weeklySession({
        dayOfWeek: 3,
        recurringFrom: new Date("2026-12-01T00:00:00.000Z"),
        recurringTo: new Date("2027-01-15T23:59:59.999Z"),
      }),
    );
    const days = occurrences.map((occurrence) =>
      occurrence.startDate.toISOString().slice(0, 10),
    );

    expect(days).toContain("2026-12-16");
    expect(days).not.toContain("2026-12-23");
    expect(days).not.toContain("2026-12-30");
    expect(days).toContain("2027-01-06");
  });

  it("keeps a break-week session that was moved to 4 January or later", () => {
    const occurrenceDate = new Date("2026-12-23T00:00:00.000Z");
    const occurrences = buildTrainingOccurrences(
      weeklySession({
        dayOfWeek: 3,
        recurringFrom: new Date("2026-12-01T00:00:00.000Z"),
        recurringTo: new Date("2027-01-15T23:59:59.999Z"),
      }),
      new Map([
        [
          occurrenceDate.toISOString(),
          {
            id: "override-1",
            trainingSessionId: "session-1",
            occurrenceDate,
            cancelled: false,
            title: null,
            description: null,
            startDate: new Date("2027-01-05T19:00:00.000Z"),
            endDate: new Date("2027-01-05T21:00:00.000Z"),
            location: null,
            coach: null,
            attendanceUrl: null,
            paymentUrl: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      ]),
    );

    expect(
      occurrences.some(
        (occurrence) =>
          occurrence.startDate.toISOString() === "2027-01-05T19:00:00.000Z",
      ),
    ).toBe(true);
    expect(
      occurrences.some(
        (occurrence) =>
          occurrence.trainingOccurrenceDate.toISOString().slice(0, 10) ===
            "2026-12-23" &&
          occurrence.startDate.toISOString().startsWith("2026-12-23"),
      ),
    ).toBe(false);
  });
});
