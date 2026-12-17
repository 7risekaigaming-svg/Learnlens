# LearnLens source guide

Open the folder containing `package.json` in your editor. Use this guide to follow one classroom action from the screen to the database.

## Start here

1. `app/portal.tsx` chooses between sign-in and the signed-in workspace. `app/auth/session.ts` restores a live session after a tab reload. The server still checks the session on requests.
2. `app/Workspace.tsx` tracks the current page, selected course and assignment, and connects screens to the classroom data. `app/shared/Navigation.tsx` contains the sidebar and top bar.
3. `app/hooks/useClassroom.ts` loads the classroom, sends actions and handles file transfers. Search for `act(` in a feature to find the action name.
4. `app/api/portal/route.ts` handles HTTP requests. It checks permissions, dispatches actions and saves changes. Read `app/permissions.ts` for allowed actions and `app/api/portal/policy.ts` for the records each role may see.
5. `aws/runtime.mjs` connects the shared API to the AWS implementation. The original Worker and offline builds use their own adapters.

## Find a feature

| Task | Screen or client code | Server or domain logic |
| --- | --- | --- |
| Sign up or verify an AWS user | `aws/Login.tsx` | `aws/service.mjs` and `aws/services/cognito.mjs` |
| Manage members and enrollment | `app/admin/Admin.tsx` | `app/api/portal/administration.ts` |
| Create or browse courses | `app/admin/CreateCourse.tsx`, `app/courses/Courses.tsx` | `app/api/portal/administration.ts` |
| Change the dashboard | `app/dashboard/Overview.tsx` | `app/api/portal/policy.ts` |
| Publish an assignment | `app/assignments/AssignmentEditor.tsx` | `publishAssignment` in `app/api/portal/classwork.ts` |
| Find, submit or revise work | `app/assignments/AssignmentList.tsx`, `app/assignments/Assignment.tsx` | `submitWork` in `app/api/portal/classwork.ts` |
| Upload attachments | `app/hooks/useClassroom.ts` | `app/api/portal/upload.ts`, `aws/services/s3.mjs` |
| Review and return feedback | `app/feedback/Feedback.tsx`, `app/feedback/Review.tsx` | `app/api/portal/draftFeedback.ts`, `returnFeedback` in `classwork.ts` |
| Ask the study coach | `app/practice/Coach.tsx` | `app/ai/classifier.ts` and `app/ai/lessons.ts` run in the browser |
| Practice, request hints and check answers | `app/practice/Practice.tsx` | `app/api/portal/practice.ts`, `app/domain/exercise.ts` |
| Explain mastery and skill gaps | `app/progress/Progress.tsx` | `app/domain/profile.ts` |
| Change appearance | `app/styles/` | `app/globals.css` controls stylesheet order |
| Edit sample accounts or classroom records | `app/access.ts` | `app/domain/seed.ts` contains fictional examples |

## Walk through the English demo

Open `app/feedback/Review.tsx` and find **Draft feedback with AI**. The button sends the submission ID and coaching focus using the `ai-draft` action. The API checks teacher access and selects the assignment skill in `draftFeedback.ts`. The classifier scores the question against the vocabulary in `lessons.ts`. For **Evidence & reasoning**, look for the lessons on claims, evidence and reasoning.

On AWS, `aws/services/feedback.mjs` provides a guided draft and can use Amazon Bedrock when configured. The teacher edits the text and enters scores. Only **Return feedback** sends the grading action. `app/domain/profile.ts` uses the first rubric score as skill evidence. Practice attempts are tracked separately from grades.

## Build and test

Use Node.js 22.23.4 and Python 3. Run commands from the project root.

| Command | Purpose |
| --- | --- |
| `npm run install:ci` | Install dependencies from the lockfile in a fresh checkout |
| `npm test` | Test learning rules and render the three roles with sample data |
| `npm run check` | Type-check, test the API, build the Worker, run the release test and create the offline demo |
| `node aws/build.mjs` | Bundle the AWS client and Lambda handler locally |
| `node aws/test.cjs` | Exercise the bundled Lambda with simulated AWS services |
| `python aws/package.py` | Create the source ZIP and the AWS deployment archive from the current build |
| `npm run offline` | Generate the standalone sample in `out/LearnLens-Offline.html` |

The generated HTML and JavaScript files combine modules for distribution. Edit the source folders and rebuild. Local builds and tests leave the deployed website untouched.

## Deployment entry points

- AWS uses `aws/build.mjs`, `aws/handler.mjs` and `aws/runtime.mjs`. DynamoDB reads and writes live in `aws/services/dynamodb.mjs`. Infrastructure is defined in `aws/template.yaml`.
- The original Worker uses `app/api/portal/runtime.ts` and `app/storage.ts`.
- The offline sample uses `scripts/offline.mjs` and `scripts/offline-runtime.mjs`. Its fictional accounts are separate from AWS.
- `app/model.ts` and `app/coach.ts` re-export the domain and AI modules so existing imports keep working.
