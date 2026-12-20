import "server-only";
import { PGlite } from "@electric-sql/pglite";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

// データの置き場所。
// - local（既定）: 手元のPostgres（PGlite）。Supabaseの契約前でも管理画面を動かすため。
// - supabase: 本番。接続は後の段で足す（設計書「技術の選定」）。
export const DATA_MODE = process.env.DATA_MODE ?? "local";

// 手元で動かすときの作り手（Supabaseの認証の代わり）
export const LOCAL_EDITOR_ID = "00000000-0000-0000-0000-0000000000e1";

const SHIM = `
  create schema if not exists auth;
  create table if not exists auth.users (id uuid primary key);
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.uid', true), '')::uuid $$;
  do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
  do $$ begin create role anon; exception when duplicate_object then null; end $$;
`;

type G = { __zukaiDb?: Promise<PGlite> };
const g = globalThis as G;

async function openLocal(): Promise<PGlite> {
  const root = process.cwd();
  const dir = path.join(root, ".local", "pgdata");
  const fresh = !existsSync(dir);
  mkdirSync(path.dirname(dir), { recursive: true });
  const db = new PGlite(dir);
  if (fresh) {
    await db.exec(SHIM);
    await db.exec(readFileSync(path.join(root, "supabase/migrations/0001_init.sql"), "utf8"));
    await db.exec(readFileSync(path.join(root, "supabase/seed.sql"), "utf8"));
    await db.exec(`insert into auth.users values ('${LOCAL_EDITOR_ID}');
      insert into profiles (id, display_name, role) values ('${LOCAL_EDITOR_ID}', '作り手（手元）', 'editor');`);
  }
  return db;
}

export function db(): Promise<PGlite> {
  if (DATA_MODE !== "local") throw new Error("Supabase への接続はまだ作っていない（DATA_MODE=local で動かす）");
  g.__zukaiDb ??= openLocal();
  return g.__zukaiDb;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await db()).query<T>(sql, params)).rows;
}
