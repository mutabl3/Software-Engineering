// Pure function: returns true if the room is available for the requested slot.
// All times are numeric minutes (e.g. 600 = 10:00).
//
// Rules:
//   AC1: Invalid range -> start >= end OR end > 1440 OR start <= now
//   AC2: Max duration  -> (end - start) > 120 is rejected
//   AC3: Blocked       -> blocked === true is rejected
//   AC4: Overlaps      -> rejected; touching endpoints (end == other.start OR
//        start == other.end) are ALLOWED.
//   AC5: Must NOT mutate the original bookings array.
export function canBook({ start, end, now, blocked, bookings }) {
  if (blocked === true) return false;
  if (start >= end) return false;
  if (end > 1440) return false;
  if (start <= now) return false;
  if (end - start > 120) return false;

  // Iterate without mutating; a copy isn't even needed since we only read.
  for (const b of bookings) {
    const overlaps = start < b.end && b.start < end;
    if (overlaps) return false;
  }
  return true;
}
