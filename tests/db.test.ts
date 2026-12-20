// スキーマと初期データを、ローカルのPostgres（PGlite）に流して確かめる。
// Supabase の auth スキーマと役割は、最小限の代役を置く。
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const READER = "00000000-0000-0000-0000-000000000001";
const EDITOR = "00000000-0000-0000-0000-000000000002";

async function as<T>(uid: string, sql: string): Promise<T[]> {
  await db.exec(`set role authenticated; select set_config('request.jwt.uid', '${uid}', false);`);
  try {
    return (await db.query<T>(sql)).rows;
  } finally {
    await db.exec("reset role;");
  }
}

beforeAll(async () => {
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.uid', true), '')::uuid $$;
    create role authenticated; create role anon;
  `);
  await db.exec(readFileSync("supabase/migrations/0001_init.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/0002_auth_profiles.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  await db.exec(`
    grant usage on schema public, auth to authenticated;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    insert into auth.users (id, email) values ('${READER}', 'reader@example.invalid'), ('${EDITOR}', 'editor@example.invalid');
    update profiles set role='editor' where id='${EDITOR}';
  `);
}, 60_000);

describe("初期データ", () => {
  it("206冊と中身が下書きで入る", async () => {
    const r = await db.query<{ n: number; d: number }>(`select count(*)::int n, count(*) filter (where status='draft')::int d from book_contents`);
    expect(r.rows[0]).toEqual({ n: 206, d: 206 });
  });
  it("図解はすべて自動チェックを通る", async () => {
    const r = await db.query<{ bad: number; n: number }>(`select count(*) filter (where not lint_ok)::int bad, count(*)::int n from diagrams`);
    expect(r.rows[0].bad).toBe(0);
    expect(r.rows[0].n).toBeGreaterThan(160);
  });
  it("図解のない本が数えられる", async () => {
    const r = await db.query<{ n: number }>(`select count(*)::int n from books b where not exists (select 1 from diagrams d where d.book_id=b.id)`);
    expect(r.rows[0].n).toBe(35);
  });
});

describe("利用者", () => {
  it("ログインした人には自動で読者の記録ができる", async () => {
    const r = await db.query<{ role: string; display_name: string }>(`select role, display_name from profiles where id='${READER}'`);
    expect(r.rows[0]).toEqual({ role: "reader", display_name: "reader" });
  });
});

describe("権限", () => {
  it("読者は下書きを見られない", async () => {
    const rows = await as<{ n: number }>(READER, `select count(*)::int n from book_contents`);
    expect(rows[0].n).toBe(0);
  });
  it("作り手は下書きを見られる", async () => {
    const rows = await as<{ n: number }>(EDITOR, `select count(*)::int n from book_contents`);
    expect(rows[0].n).toBe(206);
  });
  it("作り手が公開すると、読者に見える", async () => {
    await as(EDITOR, `update book_contents set status='published', reviewed_by='${EDITOR}', reviewed_at=now() where book_id='sapiens'`);
    const rows = await as<{ book_id: string }>(READER, `select book_id from book_contents`);
    expect(rows.map((r) => r.book_id)).toEqual(["sapiens"]);
  });
  it("読者は中身を書き換えられない", async () => {
    await as(READER, `update book_contents set summary='x' where book_id='sapiens'`);
    const r = await db.query<{ summary: string }>(`select summary from book_contents where book_id='sapiens'`);
    expect(r.rows[0].summary).not.toBe("x");
  });
  it("自動チェックを通らない図は公開できない", async () => {
    await expect(
      db.exec(`update diagrams set lint_ok=false, status='published' where book_id='amuse' and slot='main'`),
    ).rejects.toThrow();
  });
  it("評価は自分の分だけ見える（公開された図だけ評価できる）", async () => {
    await as(EDITOR, `update diagrams set status='published' where book_id='amuse' and slot='main'`);
    await as(READER, `insert into diagram_ratings (user_id, diagram_id, verdict, reasons) select '${READER}', id, 'thin', '{文字が多い}' from diagrams where book_id='amuse' and slot='main'`);
    const mine = await as<{ n: number }>(READER, `select count(*)::int n from diagram_ratings`);
    expect(mine[0].n).toBe(1);
    const q = await db.query<{ thin: number }>(`select thin::int from redraw_queue where book_id='amuse'`);
    expect(q.rows[0].thin).toBe(1);
  });
  it("他人の記録は見えない", async () => {
    await as(EDITOR, `insert into records (user_id, book_id, kind) values ('${EDITOR}', 'sapiens', 'bookmark')`);
    const rows = await as<{ n: number }>(READER, `select count(*)::int n from records`);
    expect(rows[0].n).toBe(0);
  });
});
