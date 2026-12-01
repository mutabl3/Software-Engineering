import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarX,
  Clock,
  DoorClosed,
  Search,
  Info,
  Sparkles,
  Loader2,
  CalendarDays,
  AlertCircle,
} from 'lucide-react';
import { canBook } from '@/utils/booking.js';
import { combineDateTime, todayISO, validateSlot, todaysBooking } from '@/utils/slot.js';
import { explainAvailability } from '@/ai/adapter.js';
import { validateExplanationInput } from '@/ai/validate.js';

const DEFAULTS = { now: 540, blocked: false, bookings: [{ start: 600, end: 660 }] };
const MAX_DURATION_MIN = 120;

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function overlaps(a, b) {
  return a.start < b.end && b.start < a.end;
}

export default function App() {
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [startStr, setStartStr] = useState('11:00');
  const [endStr, setEndStr] = useState('12:00');
  const [blocked, setBlocked] = useState(DEFAULTS.blocked);
  const [submitted, setSubmitted] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState(null);

  const start = toMinutes(startStr);
  const end = toMinutes(endStr);

  const resetExplanation = () => {
    setExplanation(null);
    setExplainError(null);
    setExplaining(false);
  };

  const handleCheck = () => {
    const startDt = combineDateTime(startDate, startStr);
    const endDt = combineDateTime(endDate, endStr);
    setSubmitted({
      start,
      end,
      blocked,
      startDate,
      endDate,
      startDt,
      endDt,
      checkError: validateSlot(startDt, endDt),
    });
    resetExplanation();
  };

  // The final availability decision: date-aware validation first (it owns AC1/AC2/AC3
  // against real time), then the existing pure canBook() for blocked + legacy checks.
  const result = useMemo(() => {
    if (submitted == null) return null;
    if (!submitted.checkError.ok) return false;
    return canBook({
      start: submitted.start,
      end: submitted.end,
      now: DEFAULTS.now,
      blocked: submitted.blocked,
      bookings: DEFAULTS.bookings,
    });
  }, [submitted]);

  const deriveReasonCode = (sub, isAvailable) => {
    if (isAvailable) return 'FREE';
    if (!sub.checkError.ok) {
      if (sub.checkError.message.includes('Overlap')) return 'OVERLAP';
      return 'INVALID_TIME';
    }
    if (sub.blocked) return 'BLOCKED';
    if (DEFAULTS.bookings.some((b) => overlaps(sub, b))) return 'OVERLAP';
    return 'INVALID_TIME';
  };

  const handleExplain = async () => {
    if (!submitted) return;
    setExplaining(true);
    setExplainError(null);
    setExplanation(null);

    const reasonCode = deriveReasonCode(submitted, result);
    const validation = validateExplanationInput({
      isAvailable: result,
      reasonCode,
      startTime: toHHMM(submitted.start),
      endTime: toHHMM(submitted.end),
    });

    if (!validation.ok) {
      setExplainError(validation.error);
      setExplaining(false);
      return;
    }

    try {
      const out = await explainAvailability(validation.value, { useAi: false });
      setExplanation({ text: out.explanation, source: out.source });
    } catch (err) {
      setExplainError('Could not generate an explanation. Please try again.');
    } finally {
      setExplaining(false);
    }
  };

  const duration = end - start;
  const durationValid = duration > 0 && duration <= MAX_DURATION_MIN;
  const startValid = start >= DEFAULTS.now;
  const endValid = end <= 1440;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <DoorClosed size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Smart Campus Room Availability
              </h1>
              <p className="text-sm text-slate-500">
                Check whether a study room is free for your requested time slot.
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-6 md:grid-cols-5">
          {/* Form */}
          <section className="md:col-span-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Clock size={18} className="text-emerald-600" />
              Request a slot
            </h2>

            {/* Date pickers */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Start Date</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => { setStartDate(e.target.value); setSubmitted(null); resetExplanation(); }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">End Date</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => { setEndDate(e.target.value); setSubmitted(null); resetExplanation(); }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            </div>

            {/* Time pickers */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Start time</span>
                <input
                  type="time"
                  value={startStr}
                  onChange={(e) => { setStartStr(e.target.value); setSubmitted(null); resetExplanation(); }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">End time</span>
                <input
                  type="time"
                  value={endStr}
                  onChange={(e) => { setEndStr(e.target.value); setSubmitted(null); resetExplanation(); }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={blocked}
                onChange={(e) => { setBlocked(e.target.checked); setSubmitted(null); resetExplanation(); }}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Room is blocked / under maintenance
            </label>

            <button
              onClick={handleCheck}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[.98]"
            >
              <Search size={16} />
              Check availability
            </button>

            {/* Validation hints (live, pre-submit) */}
            <div className="mt-4 space-y-1 text-xs">
              {!durationValid && (
                <p className="text-amber-600">Duration must be greater than 0 and at most 120 minutes.</p>
              )}
              {!startValid && (
                <p className="text-amber-600">Start time must be after the current time ({toHHMM(DEFAULTS.now)}).</p>
              )}
              {!endValid && (
                <p className="text-amber-600">End time must be before midnight.</p>
              )}
            </div>

            {/* Result */}
            {submitted && (
              <>
              {/* Date-aware validation errors (red alert) */}
              {!submitted.checkError.ok && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-800">
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-600" />
                  <div className="flex-1">
                    <p className="font-semibold">Availability check failed</p>
                    <p className="text-sm">{submitted.checkError.message}</p>
                  </div>
                </div>
              )}

              {submitted.checkError.ok && (
              <div
                className={`mt-5 flex items-center gap-3 rounded-xl border p-4 ${
                  result
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {result ? (
                  <CalendarCheck className="shrink-0 text-emerald-600" />
                ) : (
                  <CalendarX className="shrink-0 text-rose-600" />
                )}
                <div className="flex-1">
                  <p className="font-semibold">
                    {result ? 'Available' : 'Unavailable'}
                  </p>
                  <p className="text-sm opacity-80">
                    {toHHMM(submitted.start)} – {toHHMM(submitted.end)} ({submitted.end - submitted.start} min)
                    {result ? ' can be booked.' : ' cannot be booked under the current rules.'}
                  </p>
                </div>
                <button
                  onClick={handleExplain}
                  disabled={explaining}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-[.98] disabled:opacity-60"
                >
                  {explaining ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  Explain availability
                </button>
              </div>
              )}

              {/* Explanation */}
              {explainError && (
                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  {explainError}
                </p>
              )}
              {explanation && (
                <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
                  <p className="mb-1 text-xs font-semibold text-sky-700">
                    {explanation.source === 'ai'
                      ? '🤖 Explanation (AI-generated)'
                      : '💬 Explanation (System fallback)'}
                  </p>
                  <p className="text-sm text-slate-700">{explanation.text}</p>
                </div>
              )}
              </>
            )}
            </section>

          {/* Side info */}
          <aside className="md:col-span-2 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Info size={16} className="text-slate-400" />
                Current context
              </h3>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Now</dt>
                  <dd className="font-medium">{new Date().toLocaleTimeString()}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Today</dt>
                  <dd className="font-medium">{new Date().toLocaleDateString()}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-medium">{DEFAULTS.blocked ? 'Blocked' : 'Open'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Max duration</dt>
                  <dd className="font-medium">{MAX_DURATION_MIN} min</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <CalendarDays size={16} className="text-slate-400" />
                Existing bookings (today)
              </h3>
              <ul className="space-y-2">
                <li
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                    submitted && overlaps(
                      { start: toMinutes('10:00'), end: toMinutes('11:00') },
                      { start: submitted.start, end: submitted.end }
                    )
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>10:00 – 11:00</span>
                  <span className="text-xs text-slate-400">60 min</span>
                </li>
              </ul>
              <p className="mt-2 text-xs text-slate-400">
                Hardcoded booking for today only.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-slate-700">Legacy bookings (fixture)</h3>
              <ul className="space-y-2">
                {DEFAULTS.bookings.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  >
                    <span>{toHHMM(b.start)} – {toHHMM(b.end)}</span>
                    <span className="text-xs text-slate-400">{b.end - b.start} min</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
