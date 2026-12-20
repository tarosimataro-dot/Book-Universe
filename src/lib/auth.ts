import "server-only";
import { redirect } from "next/navigation";
import { DATA_MODE, LOCAL_EDITOR_ID, query } from "./db";
import { supabaseServer } from "./supabase/server";

export type Viewer = { id: string; email: string | null; role: "reader" | "editor" };

// いまログインしている人。手元モードでは作り手として扱う。
export async function getViewer(): Promise<Viewer | null> {
  if (DATA_MODE !== "supabase") return { id: LOCAL_EDITOR_ID, email: null, role: "editor" };
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const [p] = await query<{ role: "reader" | "editor" }>(`select role from profiles where id=$1`, [data.user.id]);
  return { id: data.user.id, email: data.user.email ?? null, role: p?.role ?? "reader" };
}

// 管理画面とその操作は、作り手だけ。
export async function requireEditor(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/login");
  if (v.role !== "editor") redirect("/login?e=not-editor");
  return v;
}
