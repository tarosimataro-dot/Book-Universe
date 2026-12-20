import { requireEditor } from "@/lib/auth";
import { DATA_MODE } from "@/lib/db";

// 管理画面は作り手だけが開ける
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const v = await requireEditor();
  return (
    <>
      {DATA_MODE === "supabase" && (
        <form action="/auth/signout" method="post"
          style={{ position: "fixed", right: 16, bottom: 16, display: "flex", gap: 8, alignItems: "center", fontSize: 12, color: "var(--sub)" }}>
          {v.email}
          <button style={{ background: "transparent", color: "var(--sub)", border: "1px solid var(--line)", borderRadius: 8, padding: "4px 10px", cursor: "pointer" }}>
            ログアウト
          </button>
        </form>
      )}
      {children}
    </>
  );
}
