import { skills, now } from './common.ts';
export function seed(empty = false): any {
  const date = (d: number) => new Date(Date.now() + d * 86400000).toISOString();
  const users = empty
    ? []
    : [
        { id: 's1', name: 'Alex Morgan', role: 'student', email: 'alex@example.test' },
        { id: 's2', name: 'Jordan Lee', role: 'student', email: 'jordan@example.test' },
        { id: 't1', name: 'Dr. Sarah Chen', role: 'teacher', email: 'sarah@example.test' },
        { id: 'admin', name: 'Taylor Brooks', role: 'admin', email: 'taylor@example.test' },
      ];
  const courses = empty
    ? []
    : [
        {
          id: 'math',
          name: 'Mathematics',
          code: 'MATH 101',
          description: 'Build confidence, one problem at a time.',
          teacher: 't1',
          students: ['s1', 's2'],
          color: 'blue',
          icon: 'math',
        },
        {
          id: 'english',
          name: 'English Language Arts',
          code: 'ENG 102',
          description: 'Find your voice. Make your argument.',
          teacher: 't1',
          students: ['s1', 's2'],
          color: 'teal',
          icon: 'book',
        },
        {
          id: 'science',
          name: 'Biology',
          code: 'BIO 101',
          description: 'Explore the science of living things.',
          teacher: 't1',
          students: ['s1', 's2'],
          color: 'purple',
          icon: 'science',
        },
      ];
  const rubric = (skill: string) => [
    { name: skill, max: 10 },
    { name: 'Clarity of explanation', max: 10 },
  ];
  const assignments = empty
    ? []
    : [
        {
          id: 'a1',
          course: 'math',
          title: 'Linear equations in the real world',
          instructions:
            'Model a real-world situation with a linear equation. Solve 3x + 7 = 22, show each operation on both sides, and check your answer. Then write a short explanation of what x represents.',
          due: date(2),
          rubric: rubric(skills[0]),
          skill: skills[0],
          resubmit: true,
          published: true,
          files: [],
        },
        {
          id: 'a2',
          course: 'english',
          title: 'Making a compelling argument',
          instructions:
            'Write a 400-word argument about a change you would make at school. State your claim, give two pieces of evidence, and explain how each supports your claim.',
          due: date(4),
          rubric: rubric(skills[1]),
          skill: skills[1],
          resubmit: true,
          published: true,
          files: [],
        },
        {
          id: 'a3',
          course: 'science',
          title: 'Investigating plant growth',
          instructions:
            'Design an experiment to test how light affects plant growth. Identify the independent, dependent, and controlled variables. Explain how you would measure your results.',
          due: date(6),
          rubric: rubric(skills[2]),
          skill: skills[2],
          resubmit: false,
          published: true,
          files: [],
        },
        {
          id: 'a4',
          course: 'math',
          title: 'Solving multi-step equations',
          instructions: 'Solve 2x + 6 = 18. Explain each step and verify your answer.',
          due: date(-4),
          rubric: rubric(skills[0]),
          skill: skills[0],
          resubmit: true,
          published: true,
          files: [],
        },
      ];
  const submissions = empty
    ? []
    : [
        {
          id: 'sub1',
          assignment: 'a4',
          student: 's1',
          text: '2x + 6 = 18. I subtracted 6, then divided by 2. x = 6.',
          files: [],
          status: 'returned',
          created: date(-5),
          feedback:
            'You are choosing the right operations. Show what happens on both sides of the equation, then substitute your answer back in to check it.',
          scores: [6, 8],
          returned: date(-2),
          history: [
            { text: '2x + 6 = 18. I subtracted 6, then divided by 2. x = 6.', files: [], at: date(-5) },
          ],
        },
        {
          id: 'sub2',
          assignment: 'a4',
          student: 's2',
          text: 'I got x = 6 by subtracting six and dividing by two.',
          files: [],
          status: 'submitted',
          created: date(-3),
          history: [
            { text: 'I got x = 6 by subtracting six and dividing by two.', files: [], at: date(-3) },
          ],
        },
      ];
  const attempts = empty
    ? []
    : [0, 1, 2, 3, 4, 5].map((n) => ({
        id: 'hist' + n,
        student: 's1',
        skill: skills[n < 4 ? 0 : 1],
        correct: n !== 0 && n !== 2,
        hinted: false,
        at: date(-12 + n * 2),
        question: 'Sample practice ' + (n + 1),
        answer: n === 0 ? '4' : '6',
        level: n < 3 ? 1 : 2,
      }));
  return {
    users,
    courses,
    assignments,
    submissions,
    attempts,
    practice: skills.map((skill) => ({ skill, approved: true, enabled: true, title: '', note: '' })),
    sessions: [],
    files: [],
    retention: 365,
    created: now(),
  };
}
