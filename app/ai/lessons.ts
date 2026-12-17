// Multinomial naive Bayes. Each row contains a synthetic training corpus,
// an instructional move, and a worked example for one learning intent.
export const lessons = [
  [
    [
      'balance subtract add isolate both sides inverse operation solve equation move number plus minus',
      'Keep both sides equal',
      'Undo addition or subtraction on both sides before dividing. Write the new equation on its own line.',
      'For 3x + 4 = 19, subtract 4 on each side. Now 3x = 15.',
    ],
    [
      'divide multiply coefficient factor times multiplication division isolate x quotient',
      'Find one copy of x',
      'Divide both sides by the coefficient. Explain why that leaves one copy of the unknown.',
      'If 5x = 30, five equal groups total 30. Each group is 6.',
    ],
    [
      'check verify substitute substitution answer solution plug back correct original test',
      'Check the result',
      'Replace the variable in the original equation and compare the two sides.',
      'Test x = 4 in 2x + 1 = 9. The left side is 8 + 1, so both sides equal 9.',
    ],
  ],
  [
    [
      'claim thesis opinion argument position statement topic main idea argue',
      'Make a precise claim',
      'State one position someone could challenge. Name the change and who would benefit.',
      'Try “A quiet study period would help commuters finish homework” instead of “Study is good.”',
    ],
    [
      'evidence facts proof sources study statistic data support example research numbers',
      'Choose relevant evidence',
      'Find a measurable observation that directly tests the claim. Identify its source.',
      'To evaluate a reading program, compare reading scores before and after it. Attendance alone measures something else.',
    ],
    [
      'reasoning explain why because link connect connection supports reasoning relates logic',
      'Explain the link',
      'Follow the evidence with a sentence explaining why the observation supports the claim. Mention one alternative explanation.',
      'More library visits after extended hours suggest improved access, though exams may also increase visits.',
    ],
  ],
  [
    [
      'independent change manipulate change light hours input vary treatment',
      'Identify the input',
      'Name the factor you change on purpose and list two settings to compare.',
      'If you give plants two or six hours of light, the input is hours of light.',
    ],
    [
      'dependent measure height result output record outcome growth measured measurement',
      'Define the outcome',
      'Specify what you measure, the units and the time of observation.',
      'Measure stem height in centimeters every Friday at noon.',
    ],
    [
      'controlled control constant fixed same keep fair trial water soil pot conditions',
      'Keep the comparison fair',
      'List factors that could affect the outcome and describe how you will hold each constant.',
      'Use identical pots and equal water for both groups so those factors do not explain the difference.',
    ],
  ],
];
