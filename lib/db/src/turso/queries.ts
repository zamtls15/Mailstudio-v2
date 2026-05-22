import { desc, eq } from "drizzle-orm";
import { emailSends, type InsertEmailSend, type EmailSend } from "./schema";
import type { DbInstance } from "./client";

export async function insertEmailSend(
  db: DbInstance,
  data: InsertEmailSend
): Promise<void> {
  await db.insert(emailSends).values(data);
}

export async function listEmailSends(
  db: DbInstance,
  limit = 50
): Promise<EmailSend[]> {
  return db
    .select()
    .from(emailSends)
    .orderBy(desc(emailSends.createdAt))
    .limit(limit);
}

export async function getEmailSend(
  db: DbInstance,
  id: string
): Promise<EmailSend | undefined> {
  const rows = await db
    .select()
    .from(emailSends)
    .where(eq(emailSends.id, id))
    .limit(1);
  return rows[0];
}

export async function clearEmailSends(db: DbInstance): Promise<void> {
  await db.delete(emailSends);
}
