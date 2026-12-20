import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lint, renderSvg, toScene, TEMPLATE_TYPES, type DiagramSpec } from "../src/lib/diagram";

const seed = JSON.parse(readFileSync("data/prototype-seed.json", "utf8")) as { diagrams: { key: string; spec: DiagramSpec }[] };

describe("図解の描画関数", () => {
  it("型テンプレートが12種ある", () => {
    expect(TEMPLATE_TYPES).toHaveLength(12);
  });
  it("試作の全図解が描けて、自動チェックを通る", () => {
    const bad = seed.diagrams.filter((d) => !lint(d.spec).ok).map((d) => d.key);
    expect(bad).toEqual([]);
  });
  it("SVGに文字が逃がされて入る", () => {
    const svg = renderSvg({ lines: [], rects: [], circs: [], texts: [{ x: 1, y: 1, t: "<A&B>", c: "#fff", fs: 12, fw: "700", an: "start", ff: "x" }] });
    expect(svg).toContain("&lt;A&amp;B&gt;");
  });
  it("壊れた設計書は自動チェックで止まる", () => {
    const r = lint({ kind: "template", type: "cycle", params: { title: "とても長い題名がつくと一行に収まらずに図の右端からはみ出してしまうことがある", nodes: ["a", "b", "c"], caption: "c" } });
    expect(r.ok).toBe(false);
  });
  it("未知の型は描画できないと返す", () => {
    expect(lint({ kind: "template", type: "nope", params: {} }).problems[0]).toMatch(/描画できない/);
    expect(() => toScene({ kind: "template", type: "nope", params: {} })).toThrow();
  });
});
