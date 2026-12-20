import { LINT, TPL } from "./engine.js";
import type { DiagramSpec, LintResult, Scene } from "./types";

export type { DiagramSpec, LintResult, Scene } from "./types";

export const TEMPLATE_TYPES = Object.keys(TPL);

// 設計書から図の中間表現を作る。画面でもサーバーでも同じ関数を使う。
export function toScene(spec: DiagramSpec): Scene {
  if (spec.kind === "scene") return spec.scene;
  const tpl = TPL[spec.type];
  if (!tpl) throw new Error(`未知の型テンプレート: ${spec.type}`);
  const o = tpl(spec.params);
  return { lines: o.lines, rects: o.rects, circs: o.circs, texts: o.texts };
}

// 保存前の自動チェック（はみ出し・文字の重なり・線が文字を通る）。
export function lint(spec: DiagramSpec): LintResult {
  let problems: string[];
  try {
    problems = LINT(toScene(spec));
  } catch (e) {
    problems = [`描画できない: ${(e as Error).message}`];
  }
  return { ok: problems.length === 0, problems };
}

const esc = (s: unknown) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// 中間表現を SVG 文字列にする。試作の描画マークアップと同じ属性。
export function renderSvg(scene: Scene, opts: { label?: string; background?: boolean } = {}): string {
  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 220" role="img" aria-label="${esc(opts.label ?? "図解")}">`,
  );
  if (opts.background !== false) out.push(`<rect width="440" height="220" fill="#0B0E15"/>`);
  for (const l of scene.lines)
    out.push(
      `<path d="${esc(l.d)}" stroke="${l.c}" stroke-width="${l.w}" fill="${l.f}" fill-opacity="${l.fo}" stroke-dasharray="${l.da}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  for (const r of scene.rects)
    out.push(
      `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${r.rx}" fill="${r.c}" fill-opacity="${r.fo}" stroke="${r.c}" stroke-width="${r.sw}" stroke-dasharray="${r.da}"/>`,
    );
  for (const c of scene.circs)
    out.push(
      `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${c.c}" fill-opacity="${c.fo}" stroke="${c.c}" stroke-width="${c.sw}" stroke-dasharray="${c.da}"/>`,
    );
  for (const t of scene.texts)
    out.push(
      `<text x="${t.x}" y="${t.y}" text-anchor="${t.an}" font-family="${esc(t.ff)}" font-size="${t.fs}" font-weight="${t.fw}" fill="${t.c}">${esc(t.t)}</text>`,
    );
  out.push("</svg>");
  return out.join("");
}
