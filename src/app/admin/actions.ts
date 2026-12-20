"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth";
import { query } from "@/lib/db";

// 確認して公開する：中身と、自動チェックを通った図解をまとめて公開する。
export async function publishBook(bookId: string, formData: FormData) {
  const { id: editorId } = await requireEditor();
  const minutes = Number(formData.get("minutes")) || null;
  // 図解のサービスなので、自動チェックを通った図解が1枚もない本は公開しない
  const [ok] = await query<{ n: number }>(`select count(*)::int n from diagrams where book_id=$1 and lint_ok and status <> 'archived'`, [bookId]);
  if (!ok || ok.n === 0) throw new Error("公開できる図解がない");
  await query(
    `update book_contents set status='published', reviewed_by=$2, reviewed_at=now(), review_minutes=$3
     where id=(select id from book_contents where book_id=$1 order by version desc limit 1)`,
    [bookId, editorId, minutes],
  );
  await query(
    `update diagrams set status='published', reviewed_by=$2, reviewed_at=now()
     where book_id=$1 and lint_ok and status in ('draft','review')`,
    [bookId, editorId],
  );
  await query(`update detours set status='published' where book_id=$1 and not note_tbd`, [bookId]);
  revalidatePath("/admin");
  revalidatePath(`/admin/books/${bookId}`);
}

export async function unpublishBook(bookId: string) {
  await requireEditor();
  await query(`update book_contents set status='draft' where book_id=$1 and status='published'`, [bookId]);
  await query(`update diagrams set status='draft' where book_id=$1 and status='published'`, [bookId]);
  await query(`update detours set status='draft' where book_id=$1 and status='published'`, [bookId]);
  revalidatePath("/admin");
  revalidatePath(`/admin/books/${bookId}`);
}

// 思考の型を確かめる（自動の割り当てを直す、またはそのまま確定する）
export async function confirmThinking(bookId: string, formData: FormData) {
  const { id: editorId } = await requireEditor();
  const main = String(formData.get("main") ?? "");
  if (!main) return;
  // 自動の割り当てどおりなら source='auto' のまま確定する。違えば 'human'（直した件数として数える）
  const [cur] = await query<{ thinking_type_id: string; source: string }>(
    `select thinking_type_id, source from book_thinking_types where book_id=$1 and role='main'`, [bookId]);
  if (cur && cur.thinking_type_id === main) {
    await query(`update book_thinking_types set confirmed_by=$2, confirmed_at=now() where book_id=$1 and role='main'`, [bookId, editorId]);
    revalidatePath("/admin");
    revalidatePath(`/admin/books/${bookId}`);
    return;
  }
  await query(`delete from book_thinking_types where book_id=$1 and role='main'`, [bookId]);
  await query(
    `insert into book_thinking_types (book_id, thinking_type_id, role, source, confirmed_by, confirmed_at)
     values ($1, $2, 'main', 'human', $3, now())
     on conflict (book_id, thinking_type_id) do update set role='main', source='human', confirmed_by=$3, confirmed_at=now()`,
    [bookId, main, editorId],
  );
  revalidatePath("/admin");
  revalidatePath(`/admin/books/${bookId}`);
}
