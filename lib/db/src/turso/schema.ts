import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const emailSends = sqliteTable("email_sends", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  toAddress: text("to_address").notNull(),
  fromAddress: text("from_address").notNull(),
  subject: text("subject").notNull(),
  status: text("status", { enum: ["sent", "failed"] }).notNull(),
  resendId: text("resend_id"),
  error: text("error"),
});

export type InsertEmailSend = typeof emailSends.$inferInsert;
export type EmailSend = typeof emailSends.$inferSelect;
