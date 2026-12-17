# LearnLens on AWS

## Course and member update

Upload LearnLens-Course-Member-Update.zip to CloudShell in the same AWS account and region as the existing stack. Run the commands from the upload folder without unzipping it.

```sh
python3 LearnLens-Course-Member-Update.zip --check
AWS_REGION=us-east-2 STACK=learnlens-ms6 python3 LearnLens-Course-Member-Update.zip --update-only
```

Use the original administrator email. Verify the stack and region before typing DEPLOY. This updates the existing CloudFormation resources including Lambda and its restricted Cognito permissions. No npm install is necessary. The update-only option checks the existing stack and retains the model setting unless BEDROCK_MODEL is specified.

Refresh the classroom after deployment. Under Administrator > Manage courses, Edit course changes the teacher, code, title and description. Archive hides the course from teachers and students until Restore. Delete course requires the exact current code plus confirmation. It removes enrollments, assignments, revisions, scores, and feedback and queues files used only by this course for deletion. Accounts and skill-level practice history remain. Archive first if you may need the records. For teachers with active or archived courses, transfer them to another teacher during member removal or reassign each course first.

## First deployment

Use a standard AWS commercial account where you have permission to create CloudFormation stacks, IAM roles, Lambda functions, HTTP APIs, CloudWatch log groups, DynamoDB tables, Cognito pools and private S3 buckets. Check your course account restrictions and budget. The AWS account and resources remain yours. This package has been tested locally against simulated services. Live deployment and actual email delivery require AWS verification.

1. Open https://console.aws.amazon.com/cloudshell/home in the intended AWS account. Select US East (N. Virginia) or your preferred supported region. Use a standard CloudShell environment.
2. Choose Actions, Upload file, and upload LearnLens-AWS.zip itself. Keep the filename unchanged.
3. Run **python3 LearnLens-AWS.zip**. No npm install or local AWS credentials are needed in CloudShell. Use **python3 LearnLens-AWS.zip --check** for a local integrity check without AWS calls.
4. Verify the displayed account and region. Enter an administrator email you control. Type DEPLOY when ready to create chargeable resources. The launcher validates the template, uploads the compiled code to private S3 and runs CloudFormation. If it fails, open the stack Events tab and inspect the first failed resource. Do not send passwords, access keys or verification codes in chat.
5. Save the Portal URL output. The launcher checks the homepage and anonymous API rejection. The URL is also in the learnlens-ms6 stack Outputs under PortalURL.

## First sign-in and demonstration

Choose Administrator and Activate designated owner. Enter the exact deployment email and choose a strong password. Enter the code Cognito emails to you. The owner is the only account eligible for this flow. No sample password works here. Choose Verify email if you need to resume confirmation. The administrator dashboard shows a classroom code. Keep it inside your class.

Sign out. Choose Teacher, Sign up, and register a different email with the classroom code. Verify the email. Repeat for Student using another email. Only the first successful verified sign-in adds the new profile to New registrations. For a pre-added member, the matching verified email and assigned role are sufficient. Manual profiles do not send email. Sign back in as administrator, refresh the list, create a course with that teacher and enroll the student.

As the teacher, publish an assignment. Have the student submit a short answer and attach a small TXT file. Check that the teacher can download it after submission. Return a rubric score and edit an AI draft. As the student, complete practice and confirm the grade remains unchanged after a fresh login. Use separate browser profiles to test two accounts. Record the deployment URL, release commit and evidence before presenting. Use fictional classroom work until the deployment has been reviewed.

## Architecture and scope

The AWS build reuses the React portal, practice engine and classroom API actions. aws/build.mjs selects the AWS runtime, login screen, account labels and platform settings when bundling. See PROJECT-STRUCTURE.md for the module map. The original local development target and offline build are preserved. There is no Cloudflare or ChatGPT sign-in dependency at AWS runtime.

- API Gateway HTTP API serves the login page and same-origin /api/portal through a Node.js 22 Lambda. The endpoint is publicly reachable. Classroom requests require four-hour, revocable sessions and current membership. The Lambda uses its execution role and the runtime SDK v3.
- Cognito manages passwords and email verification. The separate administrator activation path is bound to the deployment email. The classroom code permits new users to request either non-administrator role. Teachers need a course assignment to manage practice. After removing someone, disable their Cognito identity too if future registration must be blocked.
- DynamoDB stores one compressed classroom record with version-checked transactional writes, separate audit items and expiring session hashes. This is a single-classroom pilot. The app rejects writes above 365,000 compressed bytes or 3.5 MB uncompressed. Plan partitioned records and backups before expanding. The stack starts empty. It does not import the previous browser sample or Cloudflare database.
- S3 stores private attachments. API authorization precedes each download. Individual uploads are capped at 4 MiB to allow base64 transport through Lambda. The file cap is 200 per classroom. Run retention cleanup to retry queued removals.
- The built-in AI study coach and local feedback drafts work by default. To enable optional paid Bedrock feedback generation, set BEDROCK_MODEL to an available single-region foundation model ID supporting Converse before running the launcher. For example, use the command **BEDROCK_MODEL=your-model-id python3 LearnLens-AWS.zip** with a real supported ID. The IAM permission targets that one regional model. Cross-region inference profiles require additional configuration. The model receives only curated lesson material. Verify the Amazon Bedrock draft label. If unavailable, the local draft remains usable. Re-run with the same parameter on updates to keep it enabled.

## Maintenance and cost

The same stack name, region and administrator email update the existing deployment. Changing the region or setting another STACK creates a separate classroom. HTTPS requests, authentication, storage, logs and optional model calls can incur charges. Configure AWS Budgets before a public demonstration. API throttling is not a spending cap. The app has no built-in password reset screen. Use the Cognito console to manage accounts. Protect the administrator mailbox.

To take the app down, record the stack outputs and build bucket first. Back up any needed data. Delete the learnlens-ms6 stack through CloudFormation when authorized. The attachment bucket, DynamoDB table and Cognito pool are intentionally retained. The separate private build bucket also remains. Inspect these resources and delete only confirmed, unneeded project resources to stop ongoing storage costs.

## Rebuild from source

Extract the archive and open the LearnLens folder. Use Node.js 22.23.4, npm and Python 3. Run npm run install:ci, node aws/build.mjs, node aws/test.cjs, then python3 aws/package.py. The new archive appears under out. The deployment package has no runtime npm installation step. The included tests use SDK substitutes and check the generated Lambda request path. The initial template validation against AWS runs in the launcher.

## Removing a classroom member

Under Members, select another teacher before removing an instructor with courses. Transfer and remove preserves the courses, students, grades and attached assignment resources. Removing a student deletes submitted work and practice history. Removing an enrollment alone only changes access to that course.

On AWS, removal blocks classroom re-entry for that email. The owner can add the member again without restoring old work. Removed members retains the email, role, member ID and linked Cognito subject for access control. Permanent Cognito deletion is a separate action. Type the exact email to confirm. If service communication fails, refresh and retry the pending deletion. Invite the person again only after deletion has finished. A deleted user needs a new signup.

The removed list begins with this update. Older removals and invitations without a linked login require separate review in Cognito. Do not use an unverified email to identify a deletion target. Deploy the complete stack update, including POOL_ID and the pool-specific AdminGetUser and AdminDeleteUser permissions. An older Lambda-only upload lacks these changes.
