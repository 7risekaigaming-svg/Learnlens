// These shared credentials unlock fictional personas only.
export const accounts = {
  student: { name: 'Student', email: 'alex@example.test', password: 'Study690', id: 's1' },
  teacher: { name: 'Teacher', email: 'sarah@example.test', password: 'Teach690', id: 't1' },
  admin: { name: 'Administrator', email: 'taylor@example.test', password: 'Admin690', id: 'admin' },
};
export type Role = keyof typeof accounts;
export const roles = Object.keys(accounts) as Role[];
export function checkSample(role: Role, email: string, password: string) {
  return roles.includes(role) && accounts[role].email === email && accounts[role].password === password;
}
export { permissions } from './permissions';
