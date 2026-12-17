import { BookOpen, CheckCircle2, FlaskConical, Sigma } from 'lucide-react';

export function Badge({ children, tone = 'neutral' }: any) {
  return <span className={'badge ' + tone}>{children}</span>;
}
export function Empty({ title, children }: any) {
  return (
    <div className="empty">
      <CheckCircle2 size={28} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function CourseIcon({ course }: any) {
  return (
    <span className={'course-icon ' + (course?.color || 'blue')}>
      {course?.icon === 'math' ? (
        <Sigma size={21} />
      ) : course?.icon === 'science' ? (
        <FlaskConical size={21} />
      ) : (
        <BookOpen size={21} />
      )}
    </span>
  );
}
export function Heading({ title, sub, action }: any) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {action}
    </div>
  );
}
export function SkillBars({ profiles }: any) {
  return (
    <div className="skills">
      {profiles.map((p: any) => (
        <div className="skill-row" key={p.skill}>
          <div>
            <strong>{p.skill}</strong>
            <span>{p.mastery === null ? 'Not enough evidence' : p.mastery + '%'}</span>
          </div>
          <div className="track">
            <span style={{ width: (p.mastery || 0) + '%' }} />
          </div>
          <small>
            {p.attempts} practice attempts · {p.gap}
          </small>
        </div>
      ))}
    </div>
  );
}
