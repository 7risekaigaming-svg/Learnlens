# LearnLens
## Project Information

- **Project Name:** LearnLens
- **Course:** CS 690 – Software Development Project
- **Milestone:** MS6 – Final Delivery
- **Developer:** Devkumar Bhaveshbhai Brahmbhatt
- **Development Type:** Individual Project
- **Cloud Platform:** Amazon Web Services (AWS)

## Live Application

[Launch LearnLens](https://4v1ioqun3d.execute-api.us-east-2.amazonaws.com/)

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Backend | Node.js, AWS Lambda |
| Authentication | Amazon Cognito |
| Database | Amazon DynamoDB |
| File Storage | Amazon S3 |
| API | Amazon API Gateway |
| AI | Naive Bayes, optional Amazon Bedrock |
| Version Control | Git and GitHub |

## Documentation

- [Project Structure](PROJECT-STRUCTURE.md)
- [Peer Review](PEER-REVIEW.md)
- [AWS Deployment](aws/README.md)
- [Bug Fixes](BUG-FIXES.md)
- [Known Issues](KNOWN-ISSUES.md)

Start with the [project map](PROJECT-STRUCTURE.md) for the source layout, feature walkthrough, and build commands. The [AWS setup](aws/README.md) covers the deployed classroom.

A student submits an assignment, reads rubric feedback, practices a related skill and tracks independent attempts. Teachers publish assignments, score responses and review AI suggestions. Administrators create courses, enroll people and manage retention. This is a CS 690 release candidate for fictional data.

## Peer review

Start with [the review checklist](PEER-REVIEW.md). The sample runs locally with fictional accounts and requires no AWS credentials. Please use the Peer review issue form to report results. Keep personal information out of public issues.

### Build targets

| Target | Entry point | Identity and data |
| --- | --- | --- |
| Local classroom | npm run dev | Sample roles, local D1 and R2 |
| Standalone demo | npm run offline | Browser storage and temporary file attachments |
| AWS classroom | node aws/build.mjs | Cognito, DynamoDB and private S3 |
 
For the AWS adapter run `node aws/build.mjs` and then `node aws/test.cjs`. The tests simulate AWS services. See [AWS instructions](aws/README.md) for deployment parameters and [the project map](PROJECT-STRUCTURE.md) for source modules.

## Role-based sign-in

Choose a role, select **Fill details** and sign in. Sign out before choosing another role. Refreshing a sample session returns you to sign-in. AWS live sessions survive a reload in the same tab until logout or expiry. Sample credentials are public, apply only to fictional records and do not grant access to a live classroom.

The GitHub test accounts only work in the local or offline demo. The live AWS website uses Amazon Cognito, which requires registered and verified accounts.

| Role | Sample email | Sample password | Features |
|---|---|---|---|
| Student | alex@example.test | Study690 | Enrolled courses, assignment drafts and submissions, returned feedback, AI coach, practice and personal progress |
| Teacher | sarah@example.test | Teach690 | Assigned classes, assignment publishing, rubric grading, AI feedback drafts, practice settings and class progress |
| Administrator | taylor@example.test | Admin690 | Course creation, member management, enrollment, retention and cleanup. No access to student work or grading |

## Registration and course access

Choose **Sign up** below the sign-in button. Students and teachers can register. Administrators cannot self-register through the form or API. Enter a full name and email. Demo accounts require matching passwords of 8–128 characters. Sign in with the registered email and password after the confirmation. **Fill details** is only for the built-in fictional personas.

In the same sample workspace, sign in as Administrator and open **New registrations**. Select **Refresh list** to update an open dashboard. Each registration shows name, email, role, signup time and course status. Passwords and hashes are excluded from the roster. Use **Enrollment** to enroll a student or **Create a course** to assign a teacher. A new user can sign in and choose **Check for courses** while waiting. The assignment of a course remains an administrator decision.

For the offline demo, use fictional information and a unique test password. All demo roles share the same browser storage for this file. Keep the file in one location and use the same browser profile. Storage restrictions or clearing browser data may remove local accounts. The hosted sample is isolated per signed-in owner. For shared access across devices use the live classroom after deployment.

### Worker live classroom setup

1. Apply the updated SQL migration. Set the server binding LEARNLENS_OWNER_EMAIL to the verified email of the designated classroom creator. Existing administrators retain membership without this setting. For a local mock test only, the development identity is seedy@sites.test. Do not use the development identity for a hosted classroom.
2. Sign in with the designated owner account, select Live classroom and Administrator, then create the classroom. In New registrations copy the classroom code. Give it only to intended students and teachers who have access to the hosted site.
3. Each user selects Live classroom, Sign up and Student or Teacher. Supply the code, name and matching signed-in ChatGPT email. Live mode uses the host identity rather than collecting a local password. New members have no course until assigned. Each live email belongs to one classroom.
4. POST /api/portal?signup accepts JSON with mode, role, name and email plus password for demo or code for live. It returns 201 on creation, 400 for invalid data, 403 for a disallowed role or mismatched identity, 404 for an unknown classroom and 409 for an existing account. The administrator GET response contains joinCode for the live classroom only. Registration time is stored as registeredAt. Demo credential verifiers use unique salts and PBKDF2 and are kept separate from user profiles. Removing a registered demo member deletes the corresponding verifier.

## Quick start

For an offline class demonstration, open LearnLens-Offline.html in Chrome or Edge after extracting the ZIP. Select Student, Teacher or Administrator in the sample workspace. This single-device edition uses browser storage when available. Attachments last only in memory. Fictional records persist across role changes. To start fresh use a separate browser profile. Never enter real student data in this edition.

The full project uses Node.js 22.23.4, npm, Git, a current desktop browser and internet access to the npm registry for a fresh install. Android Studio is unnecessary. The sample account is provided by the local development server on loopback. On Windows, double-click Start-LearnLens.cmd or follow the steps below.

Clone from the green Code menu on GitHub. Copy the HTTPS address and use it in the command below. For an offline Git bundle, use the extracted LearnLens.bundle file as the clone source.

```powershell
git clone https://github.com/7risekaigaming-svg/Learnlens.git LearnLens
cd LearnLens
node --version
npm.cmd run install:ci
npm.cmd run dev
```

When working from the extracted source instead, open the LearnLens folder and begin with node --version. On macOS or Linux use npm in place of npm.cmd. The predev step builds and applies the idempotent D1 SQL. Wait for the Local URL, then open http://127.0.0.1:5173/ and keep the terminal open. Use Ctrl+C to stop. If port 5173 is occupied, use the printed URL. If initialization fails, run npm run build and npm run db:local separately and read the first error. Never expose the local mock identity on a public network.

## Settings and model

No API key or environment file is needed by default. app/ai/classifier.ts implements multinomial naive Bayes with add-one smoothing on nine small authored topic vocabularies, three per skill. Known tokens select a curated tip and worked example. No evidence defaults to the first lesson. It is a narrow English classifier with no measured classroom accuracy. The separate app/domain/profile.ts rules use the last eight attempts, exclude hinted attempts, and require at least three independent attempts to show a percentage.

Optional generative feedback uses a server-only chat-completions endpoint. Configure three Worker bindings through your host's secret settings. For local configuration use an ignored .dev.vars file in the project root and restart the development server.

```dotenv
LLM_URL="https://your-provider.example/v1/chat/completions"
LLM_MODEL="your-model-id"
LLM_KEY="your-private-server-key"
```

Replace all three values with those from the provider. Use a vetted HTTPS endpoint, keep the key out of browser code, enable a provider spending cap, and use test records. After signing in as Teacher open Review submissions, enter an optional focus and choose Draft feedback with AI. Only curated lesson text goes to the provider. The source label identifies local fallback after a missing setting, timeout or malformed result. Review and edit before returning. A real provider was not connected during verification.

## Developer checks

Run npm run check for TypeScript, eight unit tests, isolated Miniflare route tests, production compilation, built Worker smoke tests and the standalone demo build. npm run verify runs the route harness alone. npm run offline writes out/LearnLens-Offline.html. npm run db:local applies SQL after building. Test data lives in unique ignored .wrangler folders. The GitHub workflow runs on push and pull request. Remote CI and branch settings are unverified.

## API and authorization

The hosting gateway must remove untrusted identity headers and supply signed-in identity. Never expose the raw Worker directly. POST /api/portal?login with JSON containing mode, role, email and password. The mode is demo or live. The role is student, teacher or admin. Live mode uses the hosting identity instead of the sample credentials. The response contains token, role, mode and expires. Send the opaque token as x-portal-session on subsequent requests, including POST /api/portal?logout to revoke it. The portal holds it in memory only. Sessions expire after four hours, belong to the signed-in identity, and are checked against current membership on live requests. D1 stores sessions in ll_logins. Apply the updated migration before serving this version. The offline edition uses in-memory sessions for demonstration only.

The UI uses x-workspace-version on writes. Refresh after a 409. Error responses contain an error string. Expect 400 for invalid input, 401 for missing identity, 403 for denied actions, 404 for unavailable resources and 413 for oversized requests.

| Route or POST action | Input and response |
|---|---|
| GET /api/portal | Role-filtered records, me, profiles, version or bootstrap flag |
| GET /api/portal?file=ID | Authorized binary attachment only |
| POST /api/portal multipart | file, up to 5 MiB, PDF/TXT/PNG/JPEG. Returns file.id |
| classroom | Creates a classroom for the configured owner |
| user, delete-user | Admin adds name, email, role or removes by id |
| course, enroll | Course uses name, code, description, teacher. Enrollment uses course, student, enrolled |
| assignment | Teacher sends course, title, instructions, ISO due, skill, rubric array of name/max, published, resubmit, files and optional id |
| submit | Student sends assignment, text, files, draft. Up to five attachments |
| ai-draft | Teacher sends submission and optional focus. Returns text and source without grading |
| feedback | Teacher sends submission, numeric scores array and feedback |
| practice-settings | Teacher sets skill, approved and enabled for the workspace |
| practice-start | Student sends skill. Returns session without the answer |
| hint, answer | Send session, plus answers array for answer. Returns hint or result with solution |
| retention, purge | Admin chooses days (30, 90, 180, 365), then initiates cleanup |

JSON requests use POST /api/portal with Content-Type application/json. For example, {"action":"practice-start","skill":"Linear equations"}. All identifiers come from a prior response. See app/api/portal/route.ts for validation and app/Workspace.tsx for client flows.

## Storage and release

app/storage.ts reads the old JSON until a successful write splits it into eight workspace-scoped entity tables. D1 batches include a version guard, mutation audit metadata and pending file deletions. The payloads still contain nested JSON. Changed collections are rewritten as a group. This favors a small class. Larger cohorts need row deltas, pagination and load tests. R2 keys use workspace/file ID. A cleanup retry processes pending deletes. Retention is manual. Review audit retention separately.

1. Back up D1 and R2 before upgrading. Apply drizzle/0000_magenta_quasar.sql to a staging D1 database. All tables use IF NOT EXISTS. Keep the old backup for rollback because schema 2 data cannot be read by the original code.
2. Bind DB to D1 and BUCKET to private R2 in the authenticated hosting environment. Keep the existing private access policy. Never deploy scripts/offline.mjs as a backend.
3. Run npm run check. Sync the reviewed commit to the authorized source repository. Build the Worker from dist/server/index.js and static assets in dist/client using the existing Sites project. Confirm the SQL tables exist on the target before accepting traffic.
4. Verify HTTPS, sign-in, sample isolation, refresh persistence and authorized file download. For a live classroom, select Live classroom and Administrator, sign in and create it, add a teacher and student by their authenticated email, create a course and enroll the student. Both accounts also need site access. Verify with separate accounts and no actual student data.
5. Record the live address, revision and timestamp. Roll back to the prior build and matching database backup if any release gate fails. See docs/Walkthrough.md for the demonstration.

