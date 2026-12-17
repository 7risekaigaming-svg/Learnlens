import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { seed, profile } from '../app/model.ts';

// Bundle only the TSX under test, using the same React instance as the renderer.
const screens = [
  'admin/Admin',
  'courses/Courses',
  'assignments/Assignment',
  'assignments/AssignmentEditor',
  'feedback/Feedback',
  'practice/Practice',
  'progress/Progress',
];
const compiled = await build({
  stdin: {
    contents: screens.map((path) => "export * from './app/" + path + "';").join('\n'),
    resolveDir: process.cwd(),
  },
  jsx: 'automatic',
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'esm',
  external: [],
  plugins: [
    {
      name: 'use-test-react',
      setup(b) {
        b.onResolve({ filter: /^react(\/jsx-runtime)?$/ }, (args) => ({
          path: import.meta.resolve(args.path),
          external: true,
        }));
      },
    },
  ],
});
const ui = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].contents).toString('base64')
);
function render(screen, role, props = {}) {
  const data = seed();
  data.me = data.users.find((user) => user.role === role);
  data.profiles = { s1: profile(data, 's1') };
  return renderToStaticMarkup(
    createElement(ui[screen], {
      data,
      teacher: role === 'teacher',
      a: data.assignments[0],
      editor: data.assignments[0],
      profiles: data.profiles.s1,
      available: data.profiles.s1,
      course: 'all',
      queue: data.submissions.filter((s) => s.status === 'submitted'),
      returned: data.submissions.filter((s) => s.status === 'returned'),
      getAssignment: (id) => data.assignments.find((a) => a.id === id),
      myAttempts: data.attempts,
      ...props,
    }),
  );
}
test('administrator can view members and enrollment', () => {
  const html = render('Admin', 'admin');
  assert.match(html, /New registrations/);
  assert.match(html, /Create a course/);
  assert.match(html, /Enrollment/);
  for (const control of ['Manage courses', 'Edit course', 'Archive', 'Delete course'])
    assert(html.includes(control), control);
});
test('teacher sees publication, draft and practice controls', () => {
  assert.match(render('AssignmentEditor', 'teacher'), /Publish for students/);
  assert.match(render('Feedback', 'teacher'), /Draft feedback with AI/);
  assert.match(render('Practice', 'teacher'), /Disable practice/);
});
test('student sees English, personal feedback, practice and progress', () => {
  assert.match(render('Courses', 'student'), /English Language Arts/);
  assert.match(render('Assignment', 'student'), /What success looks like/);
  assert.doesNotMatch(render('Feedback', 'student'), /Draft feedback with AI/);
  assert.match(render('Practice', 'student'), /AI study coach/);
  assert.match(render('Progress', 'student'), /Practice accuracy/);
});

test('returned feedback immediately suggests a lesson without a student question', () => {
  const review = feedback => render('Feedback','student',{
    returned:[{id:'demo',feedback,returned:new Date().toISOString(),scores:[5]}],
    getAssignment:()=>({skill:'Evidence & reasoning',title:'Essay',rubric:[{max:10}]})
  });
  assert.match(review('Use facts and research to support your opinion.'),/Choose relevant evidence/);
  assert.match(review('Explain why this connects to your reasoning.'),/Explain the link/);
  assert.doesNotMatch(review('Nice work!'),/Make a precise claim/);
  assert.doesNotMatch(render('Feedback','teacher'),/AI practice suggestion/);
});
