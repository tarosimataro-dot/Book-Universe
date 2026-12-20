import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook } from "@/lib/admin";
import { renderSvg, toScene, type DiagramSpec } from "@/lib/diagram";
import { confirmThinking, publishBook, unpublishBook } from "../../actions";
import s from "../../admin.module.css";

export const dynamic = "force-dynamic";

const KIND: Record<string, string> = { book: "本", place: "場所", thing: "モノ", learn: "学び" };

export default async function BookAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getBook(id);
  if (!data) notFound();
  const { book, diagrams, detours, thinking, thinkingTypes } = data;
  const main = thinking.find((t) => t.role === "main");
  const published = book.status === "published";
  const lintOk = diagrams.every((d) => d.lint_ok);

  return (
    <div className={s.wrap}>
      <p className={s.sub}><Link href="/admin">← 一覧へ</Link></p>
      <div className={s.top}>
        <h1>{book.title}</h1>
        <span className={s.tag}>
          {book.author}{book.year ? `・${book.year}` : ""}・中身 v{book.version}（出典：{book.source === "prototype" ? "試作" : book.source}）
        </span>
      </div>

      <div className={s.cols}>
        <div>
          {diagrams.length === 0 && (
            <div className={s.card}>
              <h2>図解</h2>
              <p className={s.note}>図解がまだない。型に合えば設計書を書き、合わなければ1冊ずつ描く。</p>
            </div>
          )}
          {diagrams.map((d) => {
            const svg = renderSvg(toScene(d.spec as DiagramSpec), { label: `図解：${book.title}` });
            return (
              <div className={s.card} key={d.id}>
                <h2>
                  図解{d.slot !== "main" ? `（${d.name ?? d.slot}）` : ""}・{d.type_name ?? "型なし"}
                  {d.template_key ? `・テンプレート ${d.template_key}` : "・1冊ずつ描いた図"}・v{d.version}・
                  {d.status === "published" ? "公開" : "下書き"}
                </h2>
                <div className={s.diagram} dangerouslySetInnerHTML={{ __html: svg }} />
                {d.caption && <p className={s.caption}>{d.caption}</p>}
                {d.lint_ok
                  ? <p className={s.sub}>自動チェック：問題なし</p>
                  : <ul className={s.problems}>{d.lint_problems.map((p) => <li key={p}>{p}</li>)}</ul>}
              </div>
            );
          })}

          <div className={s.card}>
            <h2>寄り道（{detours.length}）</h2>
            <table className={s.table}>
              <tbody>
                {detours.map((r) => (
                  <tr key={r.id}>
                    <td className={s.sub}>{KIND[r.kind] ?? r.kind}</td>
                    <td>
                      {r.title ?? (r.target_title ? `『${r.target_title}』` : "—")}
                      <div className={s.sub}>{r.note_tbd ? <span className={s.note}>中身が要選定（公開しない）</span> : r.note}</div>
                    </td>
                    <td className={s.sub}>{r.ease}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className={s.card}>
            <h2>確認と公開</h2>
            <ul className={s.checklist}>
              <li>要旨・主張・図の中身を本文と照合した（年号・人名・数値）</li>
              <li>物語なら、結末を明かしていない</li>
              <li>図解が自動チェックを通っている{lintOk ? "（済）" : "（不合格あり：その図は公開されない）"}</li>
            </ul>
            {published ? (
              <form action={unpublishBook.bind(null, book.id)} className={s.form}>
                <span className={s.published}>公開中</span>
                <span className={s.sub}>{book.reviewed_at ? `確認日 ${new Date(book.reviewed_at).toLocaleDateString("ja-JP")}` : ""}</span>
                <button className={s.btnGhost}>下書きに戻す</button>
              </form>
            ) : diagrams.every((d) => !d.lint_ok) ? (
              <p className={s.note}>公開できる図解がないので、まだ公開できない。</p>
            ) : (
              <form action={publishBook.bind(null, book.id)} className={s.form}>
                <label className={s.sub}>確認にかかった分数 <input name="minutes" type="number" min="0" step="1" style={{ width: 72 }} /></label>
                <button className={s.btn}>確認して公開</button>
              </form>
            )}
          </div>

          {!book.is_story && (
            <div className={s.card}>
              <h2>思考の型</h2>
              <p className={s.sub}>
                {main
                  ? `${main.confirmed_at ? "確定" : "自動の割り当て（未確定）"}：${thinkingTypes.find((t) => t.id === main.thinking_type_id)?.name}`
                  : "未設定"}
                {main?.source === "human" ? "・人が直した" : ""}
              </p>
              <form action={confirmThinking.bind(null, book.id)} className={s.form}>
                <select name="main" defaultValue={main?.thinking_type_id ?? ""}>
                  <option value="" disabled>選ぶ</option>
                  {thinkingTypes.map((t) => <option key={t.id} value={t.id}>{t.name}：{t.question}</option>)}
                </select>
                <button className={s.btnGhost}>この型で確定</button>
              </form>
            </div>
          )}

          <div className={s.card}>
            <h2>問いと答え</h2>
            <p>{book.question ?? "—"}</p>
            <p className={s.sub}>→ {book.answer ?? "—"}</p>
          </div>
          <div className={s.card}>
            <h2>要旨</h2>
            <p>{book.summary ?? "—"}</p>
          </div>
          <div className={s.card}>
            <h2>主張（{book.claims.length}）</h2>
            <ol className={s.claims}>
              {book.claims.map((c) => (
                <li key={c.idx}>
                  {c.text}
                  {c.detail && <div className={s.sub}>{c.detail}</div>}
                  {c.alt && <div className={s.alt}>別の見方：{c.alt}</div>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
