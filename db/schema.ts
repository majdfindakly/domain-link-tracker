import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const links = sqliteTable('links', {
 id: text('id').primaryKey(), owner: text('owner').notNull(), title: text('title').notNull(),
 destination: text('destination').notNull(), created: integer('created').notNull(),
}, t => [index('links_owner').on(t.owner)]);
export const visits = sqliteTable('visits', {
 id: text('id').primaryKey(), linkId: text('link_id').notNull(), time: integer('time').notNull(),
 ip: text('ip'), country: text('country'), agent: text('agent'),
 traffic: text('traffic').notNull().default('legacy'),
 details: text('details'),
}, t => [index('visits_link_time').on(t.linkId, t.time), index('visits_time').on(t.time)]);
