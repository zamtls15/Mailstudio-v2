/**
 * Turso / LibSQL database client for Email Composer Studio.
 *
 * Set these in Replit Secrets (or a .env file for local dev):
 *   VITE_TURSO_DATABASE_URL  — e.g. libsql://your-db.turso.io
 *   VITE_TURSO_AUTH_TOKEN    — Turso auth token
 *
 * When neither is set the DB layer is disabled — the app works normally
 * but send history won't be persisted.
 *
 * To connect Turso:
 *   1. Create a database at https://turso.tech
 *   2. Copy the database URL and auth token
 *   3. Add them as VITE_TURSO_DATABASE_URL and VITE_TURSO_AUTH_TOKEN secrets
 *   4. Restart the dev server
 */

import { createDbIfConfigured, type DbInstance } from "@workspace/db/turso";

const url = import.meta.env.VITE_TURSO_DATABASE_URL as string | undefined;
const authToken = import.meta.env.VITE_TURSO_AUTH_TOKEN as string | undefined;

const instance = createDbIfConfigured({ url, authToken });

/** true when VITE_TURSO_DATABASE_URL is configured */
export const isUsingTurso = instance !== null;

let ready = false;

/**
 * Returns the Drizzle db instance, or null if Turso is not configured.
 * Initialises the schema on first call.
 */
export async function getDb(): Promise<DbInstance | null> {
  if (!instance) return null;
  if (!ready) {
    await instance.ensureSchema();
    ready = true;
  }
  return instance.db;
}
