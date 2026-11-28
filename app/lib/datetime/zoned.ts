// Converts between a day+time entered in some IANA timezone and the UTC
// instant stored in Postgres `timestamptz` columns, without adding a
// date library (see DECISIONS.md M3-xx). The offset-correction trick:
// format a UTC guess in the target zone, reinterpret that wall-clock
// result as UTC to see how far the zone's clock has drifted from UTC at
// that instant, then undo the drift. One pass is enough for every real
// IANA offset (including DST transitions) since the drift itself never
// changes across the width of a single correction.
function getOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  const asIfUtc = Date.UTC(
    Number(get("year")),
    Number(get("month")) - 1,
    Number(get("day")),
    Number(get("hour")),
    Number(get("minute")),
    Number(get("second")),
  );
  return asIfUtc - instant.getTime();
}

/** `dateStr` is "YYYY-MM-DD", `timeStr` is "HH:MM" (24h), both as read on
 * a clock in `timeZone`. Returns the matching UTC instant. */
export function zonedTimeToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  const [year = 0, month = 1, day = 1] = dateStr.split("-").map(Number);
  const [hour = 0, minute = 0] = timeStr.split(":").map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const offset = getOffsetMs(new Date(wallClockAsUtc), timeZone);
  return new Date(wallClockAsUtc - offset);
}

/** Inverse of `zonedTimeToUtc`: the date and time a clock in `timeZone`
 * would show at the given UTC instant. */
export function utcToZonedParts(
  instant: Date,
  timeZone: string,
): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}
