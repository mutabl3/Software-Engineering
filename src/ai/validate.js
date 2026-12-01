import { ALLOWED_REASONS } from './contract';

export function validateExplanationInput(raw) {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, error: 'Input must be a non-null object.' };
  }

  if (typeof raw.isAvailable !== 'boolean') {
    return { ok: false, error: "'isAvailable' must be a boolean." };
  }

  if (typeof raw.reasonCode !== 'string' || !ALLOWED_REASONS.includes(raw.reasonCode)) {
    return {
      ok: false,
      error: `'reasonCode' must be one of: ${ALLOWED_REASONS.join(', ')}.`,
    };
  }

  if (typeof raw.startTime !== 'string') {
    return { ok: false, error: "'startTime' must be a string." };
  }

  if (typeof raw.endTime !== 'string') {
    return { ok: false, error: "'endTime' must be a string." };
  }

  return {
    ok: true,
    value: {
      isAvailable: raw.isAvailable,
      reasonCode: raw.reasonCode,
      startTime: raw.startTime,
      endTime: raw.endTime,
    },
  };
}
