// 図解の中間表現（440×220 の座標系）。試作の mk() が作るものと同じ形。
export type SceneLine = { d: string; c: string; w: number; da: string; f: string; fo: number };
export type SceneRect = { x: number; y: number; w: number; h: number; c: string; fo: number; rx: number; sw: number; da: string };
export type SceneCirc = { x: number; y: number; r: number; c: string; fo: number; sw: number; da: string };
export type SceneText = { x: number; y: number; t: string; c: string; fs: number; fw: string; an: string; ff: string };
export type Scene = { lines: SceneLine[]; rects: SceneRect[]; circs: SceneCirc[]; texts: SceneText[] };

// 図解の描き方。型テンプレート＋設計書か、1冊ずつ描いた図（scene をそのまま保存）。
export type DiagramSpec =
  | { kind: "template"; type: string; params: Record<string, unknown> }
  | { kind: "scene"; scene: Scene };

export type LintResult = { ok: boolean; problems: string[] };
