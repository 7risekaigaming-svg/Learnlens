import { Lightbulb } from 'lucide-react';

import { awsPortal } from '../platform';
import { Heading } from '../shared/ui';
export function Help() {
  return awsPortal ? (
    <section className="panel about">
      <h2>Using your classroom</h2>
      <p>
        Students submit assignments and use the study coach. Teachers review submitted work and approve
        feedback. Administrators assign courses and manage enrollment.
      </p>
      <p>
        Ask your administrator for a classroom code before registering. Verify your email and sign in
        using the same role.
      </p>
      <p>Files are private and limited to 4 MB each. AI practice suggestions do not affect grades.</p>
    </section>
  ) : (
    <>
      <Heading title="A thoughtful start. Room to grow." sub="LearnLens · working demonstration" />
      <section className="panel about">
        <h2>What you can try today</h2>
        <p>
          Sign out before choosing another sample role. Live classroom access follows the role assigned
          to your account.
        </p>
        <ol>
          <li>In Teacher view, create and publish an assignment.</li>
          <li>In Student view, open it, save a draft, attach a file, and submit.</li>
          <li>Switch to Teacher view and return rubric scores and feedback.</li>
          <li>
            In Student view, review the feedback, complete recommended practice, and see progress update.
          </li>
        </ol>
        <h2>Included in this milestone</h2>
        <p>
          Responsive student and teacher pages, authenticated access, server-checked role actions,
          durable sample records, private uploads, assignment history, rubric feedback, basic
          evidence-linked practice, and separate progress summaries.
        </p>
        <h2>Current boundaries</h2>
        <p>
          The AI coach recognizes nine topics in three subjects. It may misread a question. Teachers
          review drafts and choose every score. Scheduled retention and institutional identity
          integration remain future work.
        </p>
        <div className="info-strip">
          <Lightbulb size={20} />
          <span>Use sample data for demonstrations. The local classifier requires no API key.</span>
        </div>
        <h2>Files & data</h2>
        <p>
          Uploads accept PDF, TXT, PNG, and JPG up to 5 MB each. Downloads require authentication and
          authorization. Sample records are stored on the server and remain available when you return.
          Administrators can manage people, enrollments, and retention cleanup.
        </p>
      </section>
    </>
  );
}
