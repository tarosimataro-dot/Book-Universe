import "server-only";
import { query } from "./db";

export type BookRow = {
  id: string;
  title: string;
  author: string;
  year: number | null;
  is_story: boolean;
  content_status: string;
  diagrams: number;
  lint_bad: number;
  diagram_type: string | null;
  thinking: string | null;
  thinking_source: string | null;
  thinking_confirmed: boolean;
  detours_tbd: number;
};

export async function listBooks(): Promise<BookRow[]> {
  return query<BookRow>(`
    select b.id, b.title, b.author, b.year, b.is_story,
      (select status from book_contents c where c.book_id=b.id order by version desc limit 1) as content_status,
      (select count(*)::int from diagrams d where d.book_id=b.id and d.status <> 'archived') as diagrams,
      (select count(*)::int from diagrams d where d.book_id=b.id and not d.lint_ok) as lint_bad,
      (select t.name from diagrams d join diagram_types t on t.id=d.diagram_type_id where d.book_id=b.id and d.slot='main' order by d.version desc limit 1) as diagram_type,
      (select tt.name from book_thinking_types x join thinking_types tt on tt.id=x.thinking_type_id where x.book_id=b.id and x.role='main') as thinking,
      (select x.source from book_thinking_types x where x.book_id=b.id and x.role='main') as thinking_source,
      coalesce((select x.confirmed_at is not null from book_thinking_types x where x.book_id=b.id and x.role='main'), false) as thinking_confirmed,
      (select count(*)::int from detours r where r.book_id=b.id and r.note_tbd) as detours_tbd
    from books b order by b.is_story, b.title`);
}

export type Claim = { idx: number; text: string; detail: string | null; alt: string | null };
export type BookDetail = {
  id: string; title: string; author: string; year: number | null; is_story: boolean;
  content_id: string; version: number; status: string; source: string;
  summary: string | null; question: string | null; answer: string | null; claims: Claim[];
  reviewed_at: string | null; review_minutes: number | null;
};
export type DiagramRow = {
  id: string; slot: string; version: number; status: string; name: string | null; caption: string | null;
  spec: unknown; lint_ok: boolean; lint_problems: string[]; type_name: string | null; template_key: string | null;
};
export type DetourRow = { id: string; claim_idx: number | null; kind: string; title: string | null; note: string | null; note_tbd: boolean; ease: string | null; target_title: string | null };

export async function getBook(id: string) {
  const [book] = await query<BookDetail>(`
    select b.id, b.title, b.author, b.year, b.is_story, c.id as content_id, c.version, c.status, c.source,
      c.summary, c.question, c.answer, c.claims, c.reviewed_at, c.review_minutes
    from books b join book_contents c on c.book_id=b.id
    where b.id=$1 order by c.version desc limit 1`, [id]);
  if (!book) return null;
  const diagrams = await query<DiagramRow>(`
    select d.id, d.slot, d.version, d.status, d.name, d.caption, d.spec, d.lint_ok, d.lint_problems, t.name as type_name, t.template_key
    from diagrams d left join diagram_types t on t.id=d.diagram_type_id
    where d.book_id=$1 and d.status <> 'archived' order by d.slot, d.version desc`, [id]);
  const detours = await query<DetourRow>(`
    select r.id, r.claim_idx, r.kind, r.title, r.note, r.note_tbd, r.ease, tb.title as target_title
    from detours r left join books tb on tb.id=r.target_book_id where r.book_id=$1 order by r.sort`, [id]);
  const thinking = await query<{ thinking_type_id: string; role: string; source: string; confirmed_at: string | null }>(
    `select thinking_type_id, role, source, confirmed_at from book_thinking_types where book_id=$1`, [id]);
  const thinkingTypes = await query<{ id: string; name: string; definition: string; question: string }>(
    `select id, name, definition, question from thinking_types order by sort`);
  return { book, diagrams, detours, thinking, thinkingTypes };
}

export async function counts() {
  const [r] = await query<{ books: number; published: number; no_diagram: number; lint_bad: number; thinking_confirmed: number; story: number }>(`
    select count(*)::int books,
      count(*) filter (where exists (select 1 from book_contents c where c.book_id=b.id and c.status='published'))::int published,
      count(*) filter (where not exists (select 1 from diagrams d where d.book_id=b.id))::int no_diagram,
      (select count(*)::int from diagrams where not lint_ok) lint_bad,
      (select count(*)::int from book_thinking_types where role='main' and confirmed_at is not null) thinking_confirmed,
      count(*) filter (where is_story)::int story
    from books b`);
  return r;
}
