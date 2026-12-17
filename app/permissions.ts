import type { Role } from './access';
export const permissions: Record<Role, string[]> = {
  student: ['submit', 'practice-start', 'hint', 'answer'],
  teacher: ['assignment', 'feedback', 'practice-settings', 'ai-draft'],
  admin: ['course', 'user', 'delete-user', 'enroll', 'retention', 'purge'],
};
