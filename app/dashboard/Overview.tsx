import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  FileText,
  MessageSquare,
  Target,
  TrendingUp,
} from 'lucide-react';
import { date } from '../shared/dates';
import { Badge, Empty, CourseIcon } from '../shared/ui';

export function Overview({
  teacher,
  me,
  data,
  go,
  returned,
  queue,
  pending,
  nextProfile,
  getAssignment,
  myAttempts,
  row,
  setCourse,
  busy,
  start,
}: any) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">A LITTLE CLEARER, EVERY DAY</div>
          <h1>{teacher ? 'Welcome back, ' + me.name + '.' : 'Your next chapter starts here.'}</h1>
          <p>
            {teacher
              ? 'A clear view of your class. More time for meaningful feedback.'
              : `Hey ${me.name}, let’s turn a little effort into a little more confidence.`}
          </p>
        </div>
        <span className="today">
          <CalendarDays size={17} />
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </div>
      <section className="next-card">
        <div className="next-content">
          <span className="eyebrow">
            <span className="live-dot" />
            YOUR NEXT BEST STEP
          </span>
          <h2>
            {teacher
              ? `${queue.length} submission${queue.length === 1 ? '' : 's'} ready for your feedback`
              : nextProfile?.attempts
                ? 'Practice ' + nextProfile.skill.toLowerCase()
                : 'Find your starting point.'}
          </h2>
          <p>
            {teacher
              ? 'Your feedback helps students know exactly what to work on next.'
              : nextProfile?.reason || 'Start with an assignment to build your learning profile.'}
          </p>
          <button
            className="primary"
            onClick={() =>
              teacher ? go('feedback') : nextProfile ? start(nextProfile.skill) : go('assignments')
            }
            disabled={busy}
          >
            {teacher ? 'Open review queue' : nextProfile ? 'Start focused practice' : 'View assignments'}
            <ArrowRight size={17} />
          </button>
          <span className="hero-caption">
            {teacher ? 'Keep the learning moving' : 'About 3 minutes · A small step forward'}
          </span>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="art-card art-back">
            <span />
            <span />
            <span />
          </div>
          <div className="art-card art-front">
            <div className="art-icon">
              <TrendingUp size={29} />
            </div>
            <div className="art-line" />
            <div className="art-line short" />
            <div className="art-bars">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <span className="art-check">
            <Check size={23} />
          </span>
          <span className="art-star">✦</span>
        </div>
      </section>
      <div className="stats">
        <div className="stat">
          <span className="stat-icon blue">
            <FileText size={21} />
          </span>
          <div>
            <span>{teacher ? 'Awaiting review' : 'Assignments to work on'}</span>
            <strong>
              {teacher ? queue.length : pending.length}
              <small>{teacher ? 'ready for feedback' : 'up next'}</small>
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon teal">
            <MessageSquare size={21} />
          </span>
          <div>
            <span>{teacher ? 'Feedback returned' : 'Feedback to learn from'}</span>
            <strong>
              {returned.length}
              <small>{teacher ? 'learning conversations' : 'fresh perspective'}</small>
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon purple">
            <Target size={21} />
          </span>
          <div>
            <span>{teacher ? 'Students enrolled' : 'Practice completed'}</span>
            <strong>
              {teacher ? data.users.filter((u: any) => u.role === 'student').length : myAttempts.length}
              <small>{teacher ? 'across your classes' : 'steps forward'}</small>
            </strong>
          </div>
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>{teacher ? 'Your assignments' : 'Coming up next'}</h2>
              <p>
                {teacher
                  ? 'The work that moves learning forward.'
                  : 'A little planning makes room for progress.'}
              </p>
            </div>
            <button className="text-button" onClick={() => go('assignments')}>
              View all
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="assignment-list">
            {(teacher ? data.assignments : pending).slice(0, 3).map(row)}
            {!teacher && !pending.length && (
              <Empty title="You’re all caught up">
                Try a little practice while you wait for feedback.
              </Empty>
            )}
          </div>
        </section>
        <section className="panel feedback-preview">
          <div className="section-heading">
            <h2>A moment of clarity</h2>
            <MessageSquare size={19} />
          </div>
          {returned.length ? (
            <>
              <Badge tone="teal">Teacher feedback</Badge>
              <h3>{getAssignment(returned[0].assignment)?.title}</h3>
              <blockquote>“{returned[0].feedback}”</blockquote>
              <div className="teacher-sign">
                <span className="avatar tiny">
                  <BookOpen size={16} />
                </span>
                <span>
                  Instructor feedback<small>{date(returned[0].returned)}</small>
                </span>
              </div>
              <button className="text-button" onClick={() => go('assignments', returned[0].assignment)}>
                Explore feedback
                <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <Empty title="Feedback will appear here">
              Returned work is the beginning of your next step.
            </Empty>
          )}
        </section>
      </div>
      <div className="section-heading course-heading">
        <div>
          <h2>{teacher ? 'Your classes' : 'Your courses'}</h2>
          <p>Different subjects. One place to keep moving.</p>
        </div>
        <button className="text-button" onClick={() => go('courses')}>
          Explore courses
          <ArrowRight size={16} />
        </button>
      </div>
      <div className="course-grid">
        {data.courses.map((c: any) => (
          <button
            className="course-card"
            key={c.id}
            onClick={() => {
              setCourse(c.id);
              go('assignments');
            }}
          >
            <div className="course-top">
              <CourseIcon course={c} />
              <ArrowUpRight size={19} />
            </div>
            <small>{c.code}</small>
            <h3>{c.name}</h3>
            <p>{c.description}</p>
            <div className="course-foot">
              <span>{data.assignments.filter((a: any) => a.course === c.id).length} assignments</span>
              <span>
                View course
                <ChevronRight size={14} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
