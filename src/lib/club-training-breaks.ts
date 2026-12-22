/** Club wall-clock timezone for training calendar days. */
const CLUB_TIMEZONE = "Europe/Dublin";

/**
 * No club training from 22 December 2026 through 3 January 2027.
 * Training resumes on Monday 4 January 2027.
 */
export const CHRISTMAS_TRAINING_BREAK_START = "2026-12-22";
export const CHRISTMAS_TRAINING_BREAK_END = "2027-01-03";

function clubYmd(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLUB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** True when `date` falls on the Christmas training break in Europe/Dublin. */
export function isChristmasTrainingBreak(date: Date) {
  const key = clubYmd(date);
  return (
    key >= CHRISTMAS_TRAINING_BREAK_START && key <= CHRISTMAS_TRAINING_BREAK_END
  );
}
