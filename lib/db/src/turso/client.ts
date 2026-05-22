import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export interface DbConfig {
  /** libsql://your-db.turso.io — required for web client (no :memory: support) */
  url: string;
  /** Turso auth token */
  authToken?: string;
}

/**
 * Creates a Drizzle + LibSQL client configured for Turso (or any libsql remote).
 *
 * The web client works in browsers and Cloudflare Workers via HTTP/WebSocket.
 * It requires a remote URL — it does NOT support :memory: or file: URLs.
 *
 * Provider swap guide:
 *   Turso cloud:    url = "libsql://your-db.turso.io", authToken = "..."
 *   Any libsql fork: just pass a different libsql:// or https:// URL
 *
 * For local dev without Turso, omit the config entirely and handle the
 * null return from createDbIfConfigured().
 */
export function createDb(config: DbConfig) {
  const libsqlClient = createClient({
    url: config.url,
    authToken: config.authToken,
  });

  const db = drizzle(libsqlClient, { schema });

  /**
   * Idempotent schema bootstrap — runs CREATE TABLE IF NOT EXISTS.
   * Call once on app startup. Safe to call multiple times.
   *
   * For Turso production, prefer running:
   *   pnpm --filter @workspace/db run push:sqlite
   */
  const ensureSchema = async () => {
    await libsqlClient.execute(`
      CREATE TABLE IF NOT EXISTS email_sends (
        id          TEXT    PRIMARY KEY,
        created_at  INTEGER NOT NULL,
        to_address  TEXT    NOT NULL,
        from_address TEXT   NOT NULL,
        subject     TEXT    NOT NULL,
        status      TEXT    NOT NULL,
        resend_id   TEXT,
        error       TEXT
      )
    `);
  };

  return { db, libsqlClient, ensureSchema };
}

/** Returns null when url is missing/empty — callers must handle the null case. */
export function createDbIfConfigured(config: Partial<DbConfig>) {
  if (!config.url || !config.url.startsWith("libsql")) return null;
  return createDb({ url: config.url, authToken: config.authToken });
}

export type DbInstance = ReturnType<typeof createDb>["db"];
