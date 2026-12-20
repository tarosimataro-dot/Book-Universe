// 思考の型 v0（設計書「検討中のアイデア：型から探す・思考の型」の表と同じ）
// 定義・対応は案。206冊の確認で直した件数を見て見直す。
export type ThinkingType = { id: string; name: string; definition: string; question: string; diagramTypes: string[] };

export const THINKING_TYPES: ThinkingType[] = [
  { id: "causal", name: "因果", definition: "原因がつながって結果を生む", question: "何が何を引き起こすか", diagramTypes: ["I", "O"] },
  { id: "contrast", name: "対比", definition: "2〜3の見方を並べ、違いから主張を立てる", question: "何と何がどう違うか", diagramTypes: ["H", "P", "Y"] },
  { id: "decompose", name: "分解", definition: "全体を要素に分け、要素の組み合わせで説明する", question: "何でできているか", diagramTypes: ["M", "R", "BB", "F"] },
  { id: "two_axis", name: "2軸で整理", definition: "2つの観点の組み合わせで位置や領域を決める", question: "2つの観点で並べると何が見えるか", diagramTypes: ["D", "L"] },
  { id: "loop", name: "循環・強化", definition: "結果が原因に戻り、自らを強める（弱める）", question: "何が自分を強めていくか", diagramTypes: ["E"] },
  { id: "stages", name: "段階", definition: "前の段を土台に、次の段へ上がる", question: "どの段を経て進むか", diagramTypes: ["A"] },
  { id: "transform", name: "変換（前と後）", definition: "ある操作で状態が変わる。その前後を比べる", question: "何をすると、何がどう変わるか", diagramTypes: ["G", "J"] },
  { id: "degree", name: "程度・連続", definition: "両端のあいだのどこかに位置づける", question: "どこからどこまでの、どのあたりか", diagramTypes: ["S", "AA", "W", "B"] },
  { id: "time", name: "時間の変化", definition: "時間とともに起きたことや量の変化から主張を立てる", question: "何がどの順に起き、どう変わったか", diagramTypes: ["T", "C"] },
  { id: "depth", name: "表層と深層", definition: "見えている部分の下に、見えない大きな構造がある", question: "見えていない何が支えているか", diagramTypes: ["N", "K"] },
  { id: "network", name: "つながり", definition: "場所・人・ものの結びつきの網で説明する", question: "何と何がつながっているか", diagramTypes: ["U"] },
  { id: "branch", name: "分岐・絞り込み", definition: "同じ出発点から行き先が分かれる。または多くから少数に絞る", question: "どこで分かれ、何が残るか", diagramTypes: ["Q", "X"] },
];

// 図解の型テンプレート → 型カタログのID
export const TEMPLATE_TO_TYPE: Record<string, string> = {
  steps: "A", curve: "C", matrix: "D", cycle: "E", hub: "F", before: "G", contrast: "H",
  flow: "I", spectrum: "S", timeline: "T", net: "U", scale: "W",
};
