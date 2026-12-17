import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { skills } from '../model';
import { coach } from '../coach';

export function Coach({ profiles, start, busy }: any) {
  const [skill, setSkill] = useState(profiles[0].skill);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<ReturnType<typeof coach> | null>(null);
  const selected = profiles.some((p: any) => p.skill === skill) ? skill : profiles[0].skill;
  return (
    <section className="coach panel">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setResult(coach(skills.indexOf(selected), question));
        }}
      >
        <h2>
          <Sparkles size={20} /> AI study coach
        </h2>
        <label>
          Skill
          <select
            value={selected}
            onChange={(e) => {
              setSkill(e.target.value);
              setResult(null);
              setQuestion('');
            }}
          >
            {profiles.map((p: any) => (
              <option key={p.skill}>{p.skill}</option>
            ))}
          </select>
        </label>
        <label>
          What would you like to understand?
          <input
            maxLength={300}
            required
            pattern=".*[a-zA-Z].*"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              [
                'How can I check my answer?',
                'How do I connect evidence to my claim?',
                'Which variable do I measure?',
              ][skills.indexOf(selected)]
            }
          />
        </label>
        <button className="primary">
          Get guidance <ArrowRight size={15} />
        </button>
      </form>
      <div aria-live="polite">
        {result ? (
          <>
            <small>
              {result.matched.length
                ? 'Matched words · ' + result.matched.join(', ')
                : 'No topic match · starting with the basics'}
            </small>
            <h2>{result.title}</h2>
            <p>{result.tip}</p>
            <p>
              <strong>Example</strong> {result.example}
            </p>
            <button className="secondary" disabled={busy} onClick={() => start(selected)}>
              Practice this skill <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <small>ON-DEVICE LEARNING SUPPORT</small>
            <h2>Try a question in your own words.</h2>
            <p>
              Get a study tip and a worked example. The model recognizes three topics per skill. Check
              its advice with your teacher.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
