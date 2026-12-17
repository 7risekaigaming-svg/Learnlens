import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'LearnLens | A clearer way to learn',
  description:
    'Turn feedback into your next step. Courses, assignments, focused practice, and meaningful progress.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
