import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const inquiries=sqliteTable('inquiries',{id:text('id').primaryKey(),created:integer('created').notNull(),email:text('email').notNull(),kind:text('kind').notNull(),details:text('details').notNull()});
