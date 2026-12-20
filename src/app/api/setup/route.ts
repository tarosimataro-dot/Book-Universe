import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { DATA_MODE, exec, query, sqlFile } from "@/lib/db";

// 初回だけ使う：Supabase にテーブルと試作206冊の初期データを入れる。
// SETUP_TOKEN を知っている人だけが呼べる。すでに入っていれば何もしない。
// ?editor=メールアドレス を付けると、その人を作り手にする（ログイン用の利用者を先に作っておく）。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function tokenOk(given: string | null): boolean {
  const want = process.env.SETUP_TOKEN;
  if (!want || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  if (DATA_MODE !== "supabase") return NextResponse.json({ ok: false, message: "手元モードでは使わない" }, { status: 400 });
  if (!tokenOk(url.searchParams.get("token"))) return NextResponse.json({ ok: false }, { status: 404 });

  const log: string[] = [];
  const [t] = await query<{ exists: boolean }>(`select to_regclass('public.books') is not null as exists`);
  if (t.exists) {
    log.push("テーブルはすでにある（初期データは入れ直さない）");
  } else {
    await exec(sqlFile("migrations/0001_init.sql"));
    await exec(sqlFile("migrations/0002_auth_profiles.sql"));
    await exec(sqlFile("seed.sql"));
    // 先に作られていた利用者にも profiles を作る
    await exec(`insert into profiles (id, display_name) select id, split_part(coalesce(email,''),'@',1) from auth.users on conflict (id) do nothing`);
    log.push("テーブルと初期データを入れた");
  }

  const editor = url.searchParams.get("editor");
  if (editor) {
    const rows = await query<{ id: string }>(
      `update profiles set role='editor' where id=(select id from auth.users where lower(email)=lower($1)) returning id`, [editor]);
    log.push(rows.length ? `${editor} を作り手にした` : `${editor} の利用者が見つからない（Supabase で先に作る）`);
  }

  const [c] = await query<{ books: number; diagrams: number; editors: number }>(
    `select (select count(*)::int from books) books, (select count(*)::int from diagrams) diagrams,
            (select count(*)::int from profiles where role='editor') editors`);
  return NextResponse.json({ ok: true, log, counts: c });
}
