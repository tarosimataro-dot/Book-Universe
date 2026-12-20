// data/prototype-seed.json から supabase/seed.sql を作る。
// 試作の中身はすべて「下書き・出典=試作」で入れる（人が確認するまで公開しない）。
import { readFileSync, writeFileSync } from "node:fs";
import { lint, type DiagramSpec } from "../src/lib/diagram";
import { TEMPLATE_TO_TYPE, THINKING_TYPES } from "../src/lib/thinking";

type Seed = {
  books: { id: string; title: string; author: string; year: number; novel: boolean; summary: string | null; question: string | null; layout: string | null; answer: string | null; claims: unknown[] }[];
  diagrams: { key: string; book: string; name: string | null; caption: string | null; spec: DiagramSpec }[];
  detours: { book: string; sort: number; claimIdx: number; kind: string; title: string | null; note: string | null; noteTbd: boolean; ease: string | null; target: string | null; pr: boolean }[];
  cosmos: { field: unknown[]; q: unknown[] };
  edges: [string, string][];
  diagramTypes: { id: string; name: string; what: string; status: string }[];
  assign: { book: string; type: string; fit: string; idea: string }[];
};

const seed: Seed = JSON.parse(readFileSync(new URL("../data/prototype-seed.json", import.meta.url), "utf8"));
const q = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return "'" + String(v).replace(/'/g, "''") + "'";
};
const j = (v: unknown) => q(JSON.stringify(v)) + "::jsonb";
const out: string[] = ["-- 自動生成: scripts/build-seed.ts（手で編集しない）", "begin;"];
const bookIds = new Set(seed.books.map((b) => b.id));

// 型
const tplOf: Record<string, string> = Object.fromEntries(Object.entries(TEMPLATE_TO_TYPE).map(([k, v]) => [v, k]));
for (const t of seed.diagramTypes)
  out.push(`insert into diagram_types (id,name,description,is_story,template_key,catalog_status) values (${q(t.id)},${q(t.name)},${q(t.what)},${q(t.name.startsWith("物語"))},${q(tplOf[t.id] ?? null)},${q(t.status)});`);
THINKING_TYPES.forEach((t, i) => {
  out.push(`insert into thinking_types (id,name,definition,question,sort) values (${q(t.id)},${q(t.name)},${q(t.definition)},${q(t.question)},${i});`);
  for (const d of t.diagramTypes) out.push(`insert into diagram_thinking_map values (${q(d)},${q(t.id)});`);
});

// 本と中身
for (const b of seed.books) {
  out.push(`insert into books (id,title,author,year,is_story) values (${q(b.id)},${q(b.title)},${q(b.author)},${q(b.year)},${q(b.novel)});`);
  out.push(`insert into book_contents (book_id,version,status,source,summary,question,answer,layout,claims) values (${q(b.id)},1,'draft','prototype',${q(b.summary)},${q(b.question)},${q(b.answer)},${q(b.layout)},${j(b.claims)});`);
}

// 図解（自動チェックを走らせて結果も入れる）
const assignType = Object.fromEntries(seed.assign.map((a) => [a.book, a.type]));
const typeIds = new Set(seed.diagramTypes.map((t) => t.id));
let lintFail = 0;
for (const d of seed.diagrams) {
  const r = lint(d.spec);
  if (!r.ok) lintFail++;
  const fromTpl = d.spec.kind === "template" ? TEMPLATE_TO_TYPE[d.spec.type] : undefined;
  const typeId = fromTpl ?? (typeIds.has(assignType[d.book]) ? assignType[d.book] : null);
  const slot = d.key === d.book ? "main" : d.key;
  out.push(`insert into diagrams (book_id,slot,version,status,source,name,caption,spec,diagram_type_id,lint_ok,lint_problems) values (${q(d.book)},${q(slot)},1,'draft','prototype',${q(d.name)},${q(d.caption)},${j(d.spec)},${q(typeId)},${q(r.ok)},${j(r.problems)});`);
}

// 思考の型（図解の型からの自動割り当て。確認者が直す）
const toThinking: Record<string, string> = {};
THINKING_TYPES.forEach((t) => t.diagramTypes.forEach((d) => (toThinking[d] = t.id)));
let autoTT = 0;
for (const a of seed.assign) {
  const tt = toThinking[a.type];
  if (!tt || !bookIds.has(a.book)) continue;
  autoTT++;
  out.push(`insert into book_thinking_types (book_id,thinking_type_id,role,source) values (${q(a.book)},${q(tt)},'main','auto');`);
}

// 宇宙
type Node = [string, number?, number?, unknown[]?];
const walkTree = (tree: "field" | "q", items: unknown[]) => {
  (items as [string, number, number, [string, [string, string[]][]][]][]).forEach(([cl, x, y, gals], i) => {
    const cid = `${tree}:${i}`;
    out.push(`insert into cosmos_nodes (id,tree,parent_id,level,label,x,y,sort) values (${q(cid)},${q(tree)},null,1,${q(cl)},${q(x)},${q(y)},${i});`);
    gals.forEach(([gal, qs], gi) => {
      const gid = `${cid}.${gi}`;
      out.push(`insert into cosmos_nodes (id,tree,parent_id,level,label,sort) values (${q(gid)},${q(tree)},${q(cid)},2,${q(gal)},${gi});`);
      qs.forEach(([qq, bks], qi) => {
        const qid = `${gid}.${qi}`;
        out.push(`insert into cosmos_nodes (id,tree,parent_id,level,label,sort) values (${q(qid)},${q(tree)},${q(gid)},3,${q(qq)},${qi});`);
        bks.filter((b) => bookIds.has(b)).forEach((b, bi) => out.push(`insert into cosmos_members values (${q(qid)},${q(b)},${bi});`));
      });
    });
  });
};
walkTree("field", seed.cosmos.field as Node[]);
walkTree("q", seed.cosmos.q as Node[]);
const seen = new Set<string>();
for (const [a, b] of seed.edges) {
  const k = [a, b].sort().join("|");
  if (!bookIds.has(a) || !bookIds.has(b) || seen.has(k)) continue;
  seen.add(k);
  out.push(`insert into book_edges values (${q(a)},${q(b)});`);
}

// 寄り道（試作の読者コメントは捨てる）
for (const d of seed.detours)
  out.push(`insert into detours (book_id,claim_idx,kind,title,note,note_tbd,ease,target_book_id,pr,sort) values (${q(d.book)},${q(d.claimIdx)},${q(d.kind)},${q(d.title)},${q(d.note)},${q(d.noteTbd)},${q(d.ease)},${q(d.target && bookIds.has(d.target) ? d.target : null)},${q(d.pr)},${q(d.sort)});`);

out.push("commit;");
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n") + "\n");
console.log(`books=${seed.books.length} diagrams=${seed.diagrams.length} lintFail=${lintFail} autoThinking=${autoTT} detours=${seed.detours.length} edges=${seen.size}`);
