import "server-only";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

// データの置き場所。
// - local（既定）: 手元のPostgres（PGlite）。Supabaseなしで管理画面を動かすため。
// - supabase: 本番。DATABASE_URL（Supabase の接続文字列）につなぐ。
//   サーバーだけが使う。読者向けの画面はこの経路ではなく、ログインした人の権限（RLS）で読む。
export const DATA_MODE = process.env.DATA_MODE ?? "local";

// 手元で動かすときの作り手（Supabaseの認証の代わり）
export const LOCAL_EDITOR_ID = "00000000-0000-0000-0000-0000000000e1";

type Runner = { query<T>(sql: string, params?: unknown[]): Promise<T[]>; exec(sql: string): Promise<void> };
type G = { __zukaiDb?: Promise<Runner> };
const g = globalThis as G;

const SHIM = `
  create schema if not exists auth;
  create table if not exists auth.users (id uuid primary key, email text);
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.uid', true), '')::uuid $$;
  do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
  do $$ begin create role anon; exception when duplicate_object then null; end $$;
`;

export function sqlFile(name: string): string {
  return readFileSync(path.join(process.cwd(), "supabase", name), "utf8");
}

async function openLocal(): Promise<Runner> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = path.join(process.cwd(), ".local", "pgdata");
  const fresh = !existsSync(dir);
  mkdirSync(path.dirname(dir), { recursive: true });
  const db = new PGlite(dir);
  if (fresh) {
    await db.exec(SHIM);
    await db.exec(sqlFile("migrations/0001_init.sql"));
    await db.exec(sqlFile("migrations/0002_auth_profiles.sql"));
    await db.exec(sqlFile("seed.sql"));
    await db.exec(`insert into auth.users (id, email) values ('${LOCAL_EDITOR_ID}', 'local@example.invalid');
      update profiles set display_name='作り手（手元）', role='editor' where id='${LOCAL_EDITOR_ID}';`);
  }
  return {
    query: async <T,>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows,
    exec: async (sql: string) => { await db.exec(sql); },
  };
}

async function openSupabase(): Promise<Runner> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL が設定されていない");
  const { default: postgres } = await import("postgres");
  // Supabase の接続プール（transaction モード）では prepare を使えない
  const sql = postgres(url, { prepare: false, max: 1, idle_timeout: 20 });
  return {
    query: async <T,>(text: string, params: unknown[] = []) =>
      (await sql.unsafe(text, params as never[])) as unknown as T[],
    exec: async (text: string) => { await sql.unsafe(text); },
  };
}

function runner(): Promise<Runner> {
  g.__zukaiDb ??= DATA_MODE === "supabase" ? openSupabase() : openLocal();
  return g.__zukaiDb;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await runner()).query<T>(sql, params);
}

export async function exec(sql: string): Promise<void> {
  return (await runner()).exec(sql);
}
