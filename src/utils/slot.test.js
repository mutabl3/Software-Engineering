import { describe, it, expect } from 'vitest';
import { combineDateTime, todayISO, validateSlot, todaysBooking } from './slot.js';

function futureDate(offsetMin) {
  return new Date(Date.now() + offsetMin * 60000);
}
function futureISO(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('combineDateTime', () => {
  it('produces a Date from YYYY-MM-DD and HH:MM', () => {
    const d = combineDateTime('2026-06-01', '09:30');
    expect(d).toBeInstanceOf(Date);
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getHours()).toBe(9);
    expect(d.getMinutes()).toBe(30);
  });
});

describe('todayISO', () => {
  it('returns today as YYYY-MM-DD', () => {
    const today = new Date();
    const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    expect(todayISO()).toBe(expected);
  });
});

describe('todaysBooking', () => {
  it('is today 10:00 to 11:00', () => {
    const b = todaysBooking();
    expect(b.start.getHours()).toBe(10);
    expect(b.end.getHours()).toBe(11);
    expect(b.end - b.start).toBe(60 * 60 * 1000);
  });
});

describe('validateSlot', () => {
  it('AC1: past start time -> "Error: Start time must be in the future."', () => {
    const past = new Date(Date.now() - 10 * 60000);
    const end = futureDate(30);
    const r = validateSlot(past, end);
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Error: Start time must be in the future.');
  });

  it('AC1: start exactly now -> rejected (not strictly future)', () => {
    const now = new Date();
    const end = futureDate(30);
    const r = validateSlot(now, end);
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Error: Start time must be in the future.');
  });

  it('AC2: end before start -> "Error: End time must be after Start time."', () => {
    const start = futureDate(60);
    const end = futureDate(30);
    const r = validateSlot(start, end);
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Error: End time must be after Start time.');
  });

  it('AC2: end equal to start (zero duration) -> rejected', () => {
    const t = futureDate(60);
    const r = validateSlot(t, new Date(t));
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Error: End time must be after Start time.');
  });

  it('AC2: duration > 120 min -> "Error: Maximum booking duration is 120 minutes (2 hours). Please shorten your booking."', () => {
    const start = futureDate(60);
    const end = futureDate(60 + 121);
    const r = validateSlot(start, end);
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Error: Maximum booking duration is 120 minutes (2 hours). Please shorten your booking.');
  });

  it('AC2: duration exactly 120 min -> ok (boundary inclusive)', () => {
    const now = new Date('2026-01-01T08:00:00');
    const booking = {
      start: new Date('2026-01-01T10:00:00'),
      end: new Date('2026-01-01T11:00:00'),
    };
    const start = new Date('2026-01-01T13:00:00');
    const end = new Date('2026-01-01T15:00:00');
    const r = validateSlot(start, end, { now, booking });
    expect(r.ok).toBe(true);
  });

  it('AC3: overlapping the existing booking -> "Unavailable: Overlaps with existing booking."', () => {
    const now = new Date('2026-01-01T08:00:00');
    const booking = {
      start: new Date('2026-01-01T10:00:00'),
      end: new Date('2026-01-01T11:00:00'),
    };
    const start = new Date('2026-01-01T10:30:00');
    const end = new Date('2026-01-01T10:45:00');
    const r = validateSlot(start, end, { now, booking });
    expect(r.ok).toBe(false);
    expect(r.message).toBe('Unavailable: Overlaps with existing booking.');
  });

  it('AC3: touching endpoint (start == booking.end) is allowed', () => {
    const now = new Date('2026-01-01T08:00:00');
    const booking = {
      start: new Date('2026-01-01T10:00:00'),
      end: new Date('2026-01-01T11:00:00'),
    };
    const start = new Date('2026-01-01T11:00:00');
    const end = new Date('2026-01-01T11:30:00');
    const r = validateSlot(start, end, { now, booking });
    expect(r.ok).toBe(true);
  });

  it('valid future slot with no overlap -> ok', () => {
    const tomorrow = futureISO(1);
    const r = validateSlot(combineDateTime(tomorrow, '13:00'), combineDateTime(tomorrow, '14:00'));
    expect(r.ok).toBe(true);
  });
});

describe('Duration feedback regression', () => {
  it('rejects exactly 121 minutes with actionable feedback', () => {
    const now = new Date('2026-01-01T08:00:00');
    const booking = {
      start: new Date('2026-01-01T10:00:00'),
      end: new Date('2026-01-01T11:00:00'),
    };
    const start = new Date('2026-01-01T13:00:00');
    const end = new Date('2026-01-01T15:01:00');

    const result = validateSlot(start, end, { now, booking });

    expect(result.ok).toBe(false);
    expect(result.message).toBe(
      'Error: Maximum booking duration is 120 minutes (2 hours). Please shorten your booking.'
    );
  });
});

describe('Booking data preservation', () => {
  it('AC5: preserves booking data after a 121-minute request', () => {
    const now = new Date('2026-01-01T08:00:00');
    const booking = {
      start: new Date('2026-01-01T10:00:00'),
      end: new Date('2026-01-01T11:00:00'),
    };
    const snapshot = JSON.stringify(booking);

    const start = new Date('2026-01-01T13:00:00');
    const end = new Date('2026-01-01T15:01:00');

    const result = validateSlot(start, end, { now, booking });

    expect(result.ok).toBe(false);
    expect(JSON.stringify(booking)).toBe(snapshot);
  });
});
