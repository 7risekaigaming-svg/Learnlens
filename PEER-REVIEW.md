# LearnLens peer review

Use fictional data only. This walkthrough exercises the local sample in one browser. No AWS account is required. Do not post real emails, passwords, classroom codes, session details or student work.

## Start

1. Use Git, Node.js 22.23.4 and npm. Clone the repository using its HTTPS address. Open the folder containing package.json.
2. Run `npm run install:ci`, then `npm run dev`. Open the local address shown in the terminal.
3. Select a sample role, choose **Fill details** and sign in. Sign out between roles. Use the same browser profile to keep the same sample classroom.

## Follow one assignment

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As administrator, inspect the course roster. | The roster and enrollment options are available. |
| 2 | As teacher, create a published assignment in English Language Arts. Choose Evidence & reasoning, a future deadline and two criteria worth 10 points each. Ask whether phones belong in class. | The assignment appears in the course. |
| 3 | As student, write “Phones should be allowed because everyone likes them.” Save a draft, then submit and confirm. | The submission has a history. The student cannot publish assignments. |
| 4 | As teacher, open Review submissions. Enter 5 and 8. Ask for a suggestion about facts and research. Edit it and return feedback. | The teacher controls the score and final wording. |
| 5 | As student, open Feedback. Check the rubric, then try Evidence & reasoning in Practice. Use a hint, answer and open My progress. | The attempt is recorded as hinted. The official grade remains 13/20. |
| 6 | Try attaching a plain text file renamed to a PDF to an editable draft. | The validation message appears and the file is rejected. |

## Report the result

Open **Issues**, select **New issue**, then **Peer review**. Use the short commit ID, browser, role, step number, expected outcome and actual outcome. Mark the result Pass, Fail or Blocked. Use one issue per defect. For sensitive security concerns, contact the project owner privately and leave reproduction details out of public issues.

## Reproduce automated evidence

Run `npm test`, `npm run verify` and `npm run check` for the Worker build. Run `node aws/build.mjs` followed by `node aws/test.cjs` for the AWS simulation. Neither suite measures learning outcomes or replaces a live AWS walkthrough.
