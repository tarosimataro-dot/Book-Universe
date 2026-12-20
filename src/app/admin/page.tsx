import Link from "next/link";
import { counts, listBooks, type BookRow } from "@/lib/admin";
import { DATA_MODE } from "@/lib/db";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";

const FILTERS: [string, string, (b: BookRow) => boolean][] = [
  ["all", "すべて", () => true],
  ["draft", "未確認", (b) => b.content_status !== "published"],
  ["published", "公開済み", (b) => b.content_status === "published"],
  ["nodiagram", "図解なし", (b) => b.diagrams === 0],
  ["thinking", "思考の型が未確定", (b) => !b.is_story && !b.thinking_confirmed],
  ["story", "物語", (b) => b.is_story],
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = "all" } = await searchParams;
  const [rows, c] = await Promise.all([listBooks(), counts()]);
  const filter = FILTERS.find(([k]) => k === f) ?? FILTERS[0];
  const shown = rows.filter(filter[2]);

  return (
    <div className={s.wrap}>
      <div className={s.top}>
        <h1>管理画面</h1>
        <span className={s.tag}>{DATA_MODE === "supabase" ? "Supabase" : "手元のデータベース"}で動作中・公開検証版</span>
      </div>

      <div className={s.stats}>
        <div className={s.stat}><b>{c.books}</b><span>本</span></div>
        <div className={s.stat}><b>{c.published}</b><span>確認して公開</span></div>
        <div className={s.stat}><b>{c.books - c.published}</b><span>未確認</span></div>
        <div className={s.stat}><b>{c.no_diagram}</b><span>図解なし（要作成）</span></div>
        <div className={s.stat}><b>{c.lint_bad}</b><span>自動チェック不合格</span></div>
        <div className={s.stat}><b>{c.thinking_confirmed}</b><span>思考の型を確定</span></div>
      </div>

      <nav className={s.filters}>
        {FILTERS.map(([k, label, fn]) => (
          <Link key={k} href={`/admin?f=${k}`} className={k === filter[0] ? s.on : undefined}>
            {label}（{rows.filter(fn).length}）
          </Link>
        ))}
      </nav>

      <table className={s.table}>
        <thead>
          <tr>
            <th>本</th><th>状態</th><th>図解</th><th>図解の型</th><th>思考の型</th><th>寄り道</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((b) => (
            <tr key={b.id}>
              <td>
                <Link href={`/admin/books/${b.id}`}>{b.title}</Link>
                <div className={s.sub}>{b.author}{b.year ? `・${b.year}` : ""}{b.is_story ? "・物語" : ""}</div>
              </td>
              <td>
                {b.content_status === "published"
                  ? <span className={s.published}>公開</span>
                  : <span className={s.draft}>下書き（試作）</span>}
              </td>
              <td>
                {b.diagrams === 0 ? <span className={s.warn}>なし</span>
                  : b.lint_bad > 0 ? <span className={s.bad}>チェック不合格</span>
                  : <span className={s.sub}>{b.diagrams}枚</span>}
              </td>
              <td className={s.sub}>{b.diagram_type ?? "—"}</td>
              <td className={s.sub}>
                {b.is_story ? "対象外" : b.thinking ?? "—"}
                {b.thinking && !b.thinking_confirmed ? "（自動・未確定）" : ""}
              </td>
              <td>{b.detours_tbd > 0 ? <span className={s.warn}>要選定 {b.detours_tbd}</span> : <span className={s.sub}>—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
