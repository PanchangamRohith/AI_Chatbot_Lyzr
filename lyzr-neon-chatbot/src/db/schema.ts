import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const messages = pgTable('messages', {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: text('session_id').notNull(),
    role: text('role').notNull(), // 'user' or 'assistant'
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const logs = pgTable('logs', {
    id: uuid('id').defaultRandom().primaryKey(),
    event: text('event').notNull(),
    details: text('details'),
    sessionId: text('session_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});
