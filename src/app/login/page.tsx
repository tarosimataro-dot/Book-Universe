import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DATA_MODE } from "@/lib/db";
import { supabaseServer } from "@/lib/supabase/server";

async function sendLink(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim();
  if (!email) redirect("/login?e=empty");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await supabaseServer();
  // 招待制：登録済みの人にだけリンクを送る（新しい人は作らない）
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/callback` },
  });
  redirect(error ? "/login?e=send" : "/login?sent=1");
}

const MSG: Record<string, string> = {
  empty: "メールアドレスを入れてください。",
  send: "リンクを送れなかった。招待されたアドレスか確かめてください。",
  "not-editor": "このアカウントは作り手ではないので、管理画面は開けません。",
  callback: "ログインできなかった。もう一度リンクを送ってください。",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string; sent?: string }> }) {
  const { e, sent } = await searchParams;
  if (DATA_MODE !== "supabase") redirect("/admin");
  return (
    <main style={{ maxWidth: 420, margin: "96px auto", padding: "0 24px" }}>
      <p style={{ color: "var(--sub)", fontSize: 12, letterSpacing: ".1em" }}>公開検証版・招待制</p>
      <h1 style={{ fontSize: 22, margin: "8px 0 16px" }}>ログイン</h1>
      {sent ? (
        <p>メールにログイン用のリンクを送りました。届いたリンクを、このブラウザで開いてください。</p>
      ) : (
        <form action={sendLink} style={{ display: "flex", gap: 8 }}>
          <input name="email" type="email" required placeholder="招待されたメールアドレス"
            style={{ flex: 1, background: "var(--panel)", color: "var(--text)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 10px" }} />
          <button style={{ background: "var(--teal)", color: "#0b0e15", border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 700 }}>
            リンクを送る
          </button>
        </form>
      )}
      {e && <p style={{ color: "var(--orange)", fontSize: 13 }}>{MSG[e] ?? "エラーが起きました。"}</p>}
    </main>
  );
}
