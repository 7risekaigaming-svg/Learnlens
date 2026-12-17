export type Role = 'student' | 'teacher' | 'admin';
export const skills = ['Linear equations', 'Evidence & reasoning', 'Scientific inquiry'];
export const now = () => new Date().toISOString();
export const uid = () => crypto.randomUUID();
