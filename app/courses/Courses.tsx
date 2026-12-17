import { ArrowRight } from 'lucide-react';
import { CourseIcon, Heading } from '../shared/ui';
export function Courses({ teacher, data, go, setCourse }: any) {
  return (
    <>
      <Heading
        title={teacher ? 'Space for every class.' : 'A world of things to learn.'}
        sub="Your courses, resources, and next steps, together."
      />
      <div className="course-grid">
        {data.courses.map((c: any) => (
          <section className="course-card" key={c.id}>
            <CourseIcon course={c} />
            <small>{c.code}</small>
            <h2>{c.name}</h2>
            <p>{c.description}</p>
            <p className="muted">{teacher ? c.students.length + ' enrolled' : c.code}</p>
            <button
              className="secondary"
              onClick={() => {
                setCourse(c.id);
                go('assignments');
              }}
            >
              View assignments
              <ArrowRight size={16} />
            </button>
          </section>
        ))}
      </div>
    </>
  );
}
