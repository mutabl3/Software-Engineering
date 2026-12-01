import { describe, it, expect } from 'vitest';
import { canBook } from './booking.js';

// Default fixture reused across cases.
const base = { now: 540, blocked: false, bookings: [{ start: 600, end: 660 }] };

describe('canBook', () => {
  it('T01: 660-720 (touching after an existing booking) -> true', () => {
    expect(canBook({ start: 660, end: 720, ...base })).toBe(true);
  });

  it('T02: 540-570 (starts exactly at now) -> false', () => {
    // start must be strictly after now; starting at the current minute is rejected.
    expect(canBook({ start: 540, end: 570, ...base })).toBe(false);
  });

  it('T06: 720-840 (exactly 120 mins) -> true', () => {
    expect(canBook({ start: 720, end: 840, ...base })).toBe(true);
  });

  it('T07: 720-841 (over 120 mins) -> false', () => {
    expect(canBook({ start: 720, end: 841, ...base })).toBe(false);
  });

  it('T09: 630-690 (overlap with existing booking) -> false', () => {
    expect(canBook({ start: 630, end: 690, ...base })).toBe(false);
  });

  it('T13: 660-720 with blocked=true -> false', () => {
    expect(canBook({ start: 660, end: 720, now: 540, blocked: true, bookings: [{ start: 600, end: 660 }] })).toBe(false);
  });

  it('AC5: does not mutate the bookings array', () => {
    const bookings = [{ start: 600, end: 660 }];
    const snapshot = JSON.stringify(bookings);
    canBook({ start: 660, end: 720, now: 540, blocked: false, bookings });
    expect(JSON.stringify(bookings)).toBe(snapshot);
    expect(bookings).toEqual([{ start: 600, end: 660 }]);
    expect(bookings.length).toBe(1);
  });
});
