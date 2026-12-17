export const accounts = {
  student: { name: 'Student' },
  teacher: { name: 'Teacher' },
  admin: { name: 'Administrator' },
};
export const roles = Object.keys(accounts);
import { permissions as base } from '../app/permissions';
export const permissions = { ...base, admin: [...base.admin, 'delete-identity'] };
