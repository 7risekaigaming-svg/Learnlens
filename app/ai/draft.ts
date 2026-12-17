import type { coach } from './classifier.ts';
export async function draft(lesson: ReturnType<typeof coach>, config: any, request = fetch) {
  const fallback = { text: lesson.tip + ' ' + lesson.example, source: 'Local AI · guided draft' };
  if (!config.LLM_KEY || !config.LLM_MODEL || !config.LLM_URL || !config.LLM_URL.startsWith('https://'))
    return fallback;
  try {
    const response = await request(config.LLM_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + config.LLM_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.LLM_MODEL,
        messages: [
          {
            role: 'user',
            content:
              'Write a two-sentence coaching note to a learner. Give an actionable step and a new example. No grades or assumptions about their work. Topic: ' +
              lesson.title +
              '. ' +
              lesson.tip +
              ' ' +
              lesson.example,
          },
        ],
      }),
    });
    if (response.ok) {
      const body: any = await response.json();
      const text = body.choices?.[0]?.message?.content;
      if (typeof text === 'string' && text.trim() && text.length <= 1500)
        return { text: text.trim(), source: 'Language model · review before sending' };
    }
  } catch {
    /* A provider outage must never interrupt grading. */
  }
  return fallback;
}
