import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const workspaces = sqliteTable('workspaces', {id:text('id').primaryKey(), data:text('data').notNull(), version:integer('version').notNull().default(1)});
export const members = sqliteTable('members', {email:text('email').primaryKey(), workspace:text('workspace').notNull(), role:text('role').notNull(), id:text('id').notNull(), name:text('name').notNull()});
