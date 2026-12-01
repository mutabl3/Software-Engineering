import { SYSTEM_PROMPT, buildUserPrompt } from './prompt';

const MOCK_EXPLANATIONS = {
  FREE: (input) =>
    `The room is available from ${input.startTime} to ${input.endTime}. You can book it.`,
  OVERLAP: () =>
    'The room is occupied: the requested time overlaps with an existing booking.',
  BLOCKED: () =>
    'The room is unavailable because it is currently blocked or under maintenance.',
  INVALID_TIME: () =>
    'The requested time is invalid (check duration and working hours).',
};

function mockFallback(input) {
  return {
    explanation: MOCK_EXPLANATIONS[input.reasonCode](input),
    source: 'fallback',
  };
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function explainAvailability(input, opts) {
  if (!opts?.useAi) {
    await delay(400);
    return mockFallback(input);
  }

  const timeoutMs = opts?.timeoutMs ?? 4000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system: SYSTEM_PROMPT,
        user: buildUserPrompt(input),
      }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const raw = typeof data?.explanation === 'string' ? data.explanation : '';
    const explanation = raw.slice(0, 240).trim();

    if (!explanation) throw new Error('Empty explanation from server.');

    return { explanation, source: 'ai' };
  } catch {
    return mockFallback(input);
  } finally {
    clearTimeout(timer);
  }
}
