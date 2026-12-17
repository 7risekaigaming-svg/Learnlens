import { skills, now } from './common.ts';
export function profile(data: any, student: string) {
  return skills.map((skill) => {
    const evidence = data.submissions
      .filter(
        (s: any) =>
          s.student === student &&
          s.status === 'returned' &&
          data.assignments.some((a: any) => a.id === s.assignment && a.skill === skill),
      )
      .map((s: any) => {
        const a = data.assignments.find((a: any) => a.id === s.assignment);
        return {
          title: a.title,
          feedback: s.feedback,
          score: s.scores[0],
          max: a.rubric[0].max,
          id: a.id,
        };
      });
    const p = data.attempts.filter((p: any) => p.student === student && p.skill === skill);
    const recent = p.slice(-8);
    const independent = recent.filter((p: any) => !p.hinted);
    const low = evidence.filter((e: any) => e.score / e.max < 0.7);
    const level =
      independent.length >= 3 &&
      independent.filter((p: any) => p.correct).length / independent.length >= 0.75
        ? 2
        : 1;
    const mastery =
      independent.length >= 3
        ? Math.round((independent.filter((p: any) => p.correct).length / independent.length) * 100)
        : null;
    const last = p.at(-1)?.at;
    return {
      skill,
      evidence,
      attempts: p.length,
      mastery,
      level,
      gap:
        low.length >= 2 ? 'Confirmed pattern' : low.length ? 'Tentative focus' : 'Diagnostic suggested',
      reason: low.length
        ? `Your feedback on “${low.at(-1).title}” suggests another look at ${skill.toLowerCase()}.`
        : p.length
          ? 'A little spaced practice will help check what has stuck.'
          : 'There is not enough evidence yet. Try a short diagnostic to find your starting point.',
      retentionDue: !!last && Date.now() - new Date(last).getTime() > 7 * 86400000,
    };
  });
}
