// 試作（Deep.dc.html）のデータを、本番の初期データ(JSON)に書き出す。
// 実行: cat sim.js Deep.js extract-prototype.cjs | node  （試作のトップレベル定数をそのまま読む）
{
const fs = require('fs');
const SVC = '/home/claude/svc';
const colors = "const TE='#86E3CC',BL='#93C5FD',OR='#F4A07A',YE='#FBBF24',PU='#B7A8FF',GR='#5C6678',TX='#EEEAE2',SB='#A3ABBC';";
const SP65 = new Function(colors + fs.readFileSync(SVC + '/specs65.js', 'utf8') + ';return SPEC65;')();
const cat = new Function(fs.readFileSync(SVC + '/catalog_data.js', 'utf8').replace(/module\.exports.*$/m, '') + ';return {TYPES,ASSIGN};')();
const TNM = HANDAD.__tpl;

const books = BOOKIDS.map(id => {
  const [title, author, year] = BOOKS[id];
  const st = ST[id] || [];
  const cd = CD[id] || [];
  return {
    id, title, author, year, novel: !!NOVEL[id],
    summary: SUM[id] || null,
    question: st[0] || null, layout: st[1] || null, answer: st[2] || null,
    claims: (CLAIMS[id] || []).map((t, i) => ({ idx: i, text: t, detail: (cd[i] || [])[0] || null, alt: (cd[i] || [])[1] || null })),
    landmark: LD[id] ? { year: LD[id][0], lx: LD[id][1], ly: LD[id][2] } : null,
  };
});

const strip = o => ({ lines: o.lines, rects: o.rects, circs: o.circs, texts: o.texts });
const owner = {}; Object.entries(DGS).forEach(([b, ks]) => ks.forEach(k => owner[k] = b));
const diagrams = Object.keys(HANDAD).map(key => {
  const book = owner[key] || key;
  const spec = SP65[key] ? { kind: 'template', type: SP65[key][0], params: SP65[key][1] } : { kind: 'scene', scene: strip(HANDAD[key]()) };
  return { key, book, name: DGN[key] || null, caption: (ST[book] || [])[2] || null, spec, templateName: TNM[key] || null };
}).filter(d => BOOKS[d.book]);

const detours = [];
Object.entries(SYSM).forEach(([b, ms]) => ms.forEach((m, i) => detours.push({
  book: b, sort: i, claimIdx: m[0], kind: m[1], title: m[2] || null, note: m[3] === TBD ? null : m[3],
  noteTbd: m[3] === TBD, ease: m[4] || null, target: m[5] || null, pr: !!m[6],
})));

const out = {
  source: 'svc/project/Deep.dc.html', extractedAt: new Date().toISOString(),
  books, diagrams, detours,
  cosmos: { field: SPEC.field, q: SPEC.q }, edges: EDGES, routes: ROUTES, warps: WARPS,
  diagramTypes: cat.TYPES.map(([id, name, what, slots, samples, status]) => ({ id, name, what, status })),
  assign: cat.ASSIGN.map(([book, type, fit, idea]) => ({ book, type, fit, idea })),
};
fs.writeFileSync('/home/claude/zukai-app/data/prototype-seed.json', JSON.stringify(out));
console.log('books', books.length, 'diagrams', diagrams.length, 'template', diagrams.filter(d => d.spec.kind === 'template').length,
  'detours', detours.length, 'tbd', detours.filter(d => d.noteTbd).length, 'nodiagram', books.filter(b => !diagrams.some(d => d.book === b.id)).length);
}
