import { lessons } from './lessons.ts';
function words(s: string) {
  return s.toLowerCase().match(/[a-z]+/g) || [];
}
export function coach(index: number, query: string) {
  const rows = lessons[index];
  if (!rows) throw Error('Unsupported skill');
  const samples = rows.map((row) => words(row[0]));
  const vocab = new Set(samples.flat());
  const terms = words(query).filter((t) => vocab.has(t));
  const scores = samples.map((row) =>
    terms.reduce(
      (sum, t) => sum + Math.log((1 + row.filter((w) => w === t).length) / (row.length + vocab.size)),
      0,
    ),
  );
  const choice = scores.indexOf(Math.max(...scores));
  const [, title, tip, example] = rows[choice];
  return { title, tip, example, matched: [...new Set(terms)].slice(0, 5), choice };
}
// Only an instructional topic and curated example leave the service.
