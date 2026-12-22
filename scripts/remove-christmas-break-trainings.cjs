/**
 * Remove club training events from 22 Dec 2026 through 3 Jan 2027.
 * Safe to run on every container start: a second run deletes nothing.
 */
const Database = require("better-sqlite3");

const BREAK_START = "2026-12-22";
const BREAK_END = "2027-01-03";
const CLUB_TIMEZONE = "Europe/Dublin";

function clubYmd(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLUB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function inBreak(value) {
  const key = clubYmd(value);
  return Boolean(key && key >= BREAK_START && key <= BREAK_END);
}

function dbPathFromUrl(url) {
  const trimmed = (url || "file:/data/jackals.db").trim();
  return trimmed.startsWith("file:") ? trimmed.slice("file:".length) : trimmed;
}

function tableExists(db, name) {
  const row = db
    .prepare(
      "SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?",
    )
    .get(name);
  return Boolean(row);
}

function main() {
  const dbPath = dbPathFromUrl(process.env.DATABASE_URL);
  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");

  if (!tableExists(db, "Event")) {
    console.log("Christmas break cleanup skipped: Event table is missing.");
    db.close();
    return;
  }

  const events = db
    .prepare(
      `SELECT id, title, startDate, type
       FROM Event
       WHERE trainingSessionId IS NOT NULL
         AND type IN ('TRAINING', 'FUN')`,
    )
    .all()
    .filter((event) => inBreak(event.startDate));

  const remove = db.transaction((rows) => {
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) return;

    const placeholders = ids.map(() => "?").join(", ");

    if (tableExists(db, "TrainingInvite")) {
      const inviteIds = db
        .prepare(
          `SELECT id FROM TrainingInvite WHERE eventId IN (${placeholders})`,
        )
        .all(...ids)
        .map((row) => row.id);

      if (inviteIds.length > 0) {
        const invitePlaceholders = inviteIds.map(() => "?").join(", ");
        if (tableExists(db, "TrainingInvitePaymentProof")) {
          db.prepare(
            `DELETE FROM TrainingInvitePaymentProof WHERE inviteId IN (${invitePlaceholders})`,
          ).run(...inviteIds);
        }
        if (tableExists(db, "TrainingInviteSignup")) {
          db.prepare(
            `DELETE FROM TrainingInviteSignup WHERE inviteId IN (${invitePlaceholders})`,
          ).run(...inviteIds);
        }
        db.prepare(
          `DELETE FROM TrainingInvite WHERE id IN (${invitePlaceholders})`,
        ).run(...inviteIds);
      }
    }

    if (tableExists(db, "TrainingPaygAttendance")) {
      db.prepare(
        `DELETE FROM TrainingPaygAttendance WHERE eventId IN (${placeholders})`,
      ).run(...ids);
    }
    if (tableExists(db, "EventSignup")) {
      db.prepare(
        `DELETE FROM EventSignup WHERE eventId IN (${placeholders})`,
      ).run(...ids);
    }
    if (tableExists(db, "EventReminder")) {
      db.prepare(
        `DELETE FROM EventReminder WHERE eventId IN (${placeholders})`,
      ).run(...ids);
    }
    db.prepare(`DELETE FROM Event WHERE id IN (${placeholders})`).run(...ids);
  });

  remove(events);

  const remaining = db
    .prepare(
      `SELECT id, title, startDate, type
       FROM Event
       WHERE trainingSessionId IS NOT NULL
         AND type IN ('TRAINING', 'FUN')`,
    )
    .all()
    .filter((event) => inBreak(event.startDate));

  for (const event of events) {
    console.log(
      `Removed ${event.type} ${clubYmd(event.startDate)} ${event.title}`,
    );
  }
  console.log(
    `Christmas break cleanup removed ${events.length} training event(s); ${remaining.length} remain.`,
  );

  db.close();

  if (remaining.length > 0) {
    process.exitCode = 1;
  }
}

main();
