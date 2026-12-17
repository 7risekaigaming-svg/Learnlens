import { skills } from './common.ts';
export function exercise(skill: string, level: number, index: number): any {
  const k = index % 3;
  if (skill === skills[0]) {
    const x = 3 + (index % 7);
    const a = level === 2 ? 3 : 2;
    const b = level === 2 ? 7 : 4;
    return {
      type: ['multiple choice', 'short answer', 'step by step'][k],
      prompt: `Solve ${a}x + ${b} = ${a * x + b}. What is x?`,
      steps:
        k === 2
          ? [`Subtract ${b} from both sides. What is ${a}x?`, 'Divide both sides. What is x?']
          : null,
      expected: k === 2 ? [String(a * x), String(x)] : [String(x)],
      options: [String(x - 1), String(x), String(x + 2), String(x + 1)],
      hint: `Keep the equation balanced: subtract ${b} from both sides first.`,
      solution: `Subtract ${b}: ${a}x = ${a * x}. Divide by ${a}: x = ${x}. Check: ${a} × ${x} + ${b} = ${a * x + b}.`,
    };
  }
  if (skill === skills[1]) {
    return [
      {
        type: 'multiple choice',
        prompt:
          'Claim: a later school start improves learning. Which evidence most directly supports this?',
        options: [
          'Many students like music.',
          'A study found improved attendance and test scores after a later start.',
          'The school building is large.',
          'Some buses are blue.',
        ],
        expected: ['A study found improved attendance and test scores after a later start.'],
        hint: 'Choose a measurable result that directly connects start time to learning.',
        solution:
          'Improved attendance and test scores directly support the claim. Explain that connection rather than just listing the study.',
      },
      {
        type: 'short answer',
        prompt: 'What is the term for facts or observations used to support a claim? (One word)',
        expected: ['evidence'],
        hint: 'It begins with “e”.',
        solution: 'Evidence supports a claim. Reasoning explains why the evidence supports it.',
      },
      {
        type: 'step by step',
        prompt: 'Build an argument using the three terms: claim, evidence, reasoning.',
        steps: [
          'What names the main position?',
          'What names the supporting facts?',
          'What explains the connection?',
        ],
        expected: ['claim', 'evidence', 'reasoning'],
        hint: 'State a position, support it with facts, then explain the connection.',
        solution: 'Claim → evidence → reasoning. All three parts are needed for a supported argument.',
      },
    ][k];
  }
  return [
    {
      type: 'multiple choice',
      prompt:
        'You change the hours of light a plant receives and measure its height. What is the independent variable?',
      options: ['Plant height', 'Hours of light', 'Pot size', 'Amount of water'],
      expected: ['Hours of light'],
      hint: 'The independent variable is the one you deliberately change.',
      solution:
        'Hours of light is the independent variable. Plant height is measured, so it is the dependent variable.',
    },
    {
      type: 'short answer',
      prompt: 'A factor kept the same in every trial is a _____ variable. (One word)',
      expected: ['controlled'],
      hint: 'You keep it under control.',
      solution:
        'A controlled variable stays the same so you can isolate the effect of the independent variable.',
    },
    {
      type: 'step by step',
      prompt: 'Name the variable type: independent, dependent, or controlled.',
      steps: [
        'Hours of light that you deliberately change?',
        'Plant height that you measure?',
        'Pot size that you keep the same?',
      ],
      expected: ['independent', 'dependent', 'controlled'],
      hint: 'Change → independent. Measure → dependent. Keep the same → controlled.',
      solution: 'Light: independent. Height: dependent. Pot size: controlled.',
    },
  ][k];
}
