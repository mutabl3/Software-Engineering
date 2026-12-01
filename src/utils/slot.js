// Date-aware slot validation helpers shared between App.jsx and tests.
// Kept separate from booking.js (which stays the AC1-AC5 source of truth).

export function combineDateTime(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}`);
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Hardcoded existing booking for today from 10:00 to 11:00.
export function todaysBooking() {
  const today = todayISO();
  return {
    start: combineDateTime(today, '10:00'),
    end: combineDateTime(today, '11:00'),
  };
}

const MAX_DURATION_MIN = 120;

// Returns { ok: true } or { ok: false, message } with exact requested messages.
// `now` and `booking` are injectable for deterministic testing; they default to
// the real current time and today's hardcoded 10:00-11:00 booking.
export function validateSlot(startDt, endDt, opts) {
  const now = opts?.now ?? new Date();
  const booking = opts?.booking ?? todaysBooking();

  if (startDt <= now) {
    return { ok: false, message: 'Error: Start time must be in the future.' };
  }
  const durationMin = (endDt - startDt) / 60000;
  if (durationMin <= 0) {
    return { ok: false, message: 'Error: End time must be after Start time.' };
  }
  if (durationMin > MAX_DURATION_MIN) {
    return { ok: false, message: 'Error: Maximum booking duration is 120 minutes (2 hours). Please shorten your booking.' };
  }

  const slotOverlaps = startDt < booking.end && booking.start < endDt;
  if (slotOverlaps) {
    return { ok: false, message: 'Unavailable: Overlaps with existing booking.' };
  }

  return { ok: true };
}
