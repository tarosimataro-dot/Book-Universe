// 図解エンジン（試作 HANDAD から移植・2026-12-20）
// 元：svc/handall.js 2-12行（色・mk）＋ svc/tpl.js（型テンプレート・自動チェック）。中身は試作のまま。
/* eslint-disable */
 const TE='#86E3CC',BL='#93C5FD',OR='#F4A07A',YE='#FBBF24',PU='#B7A8FF',GR='#5C6678',TX='#EEEAE2',SB='#A3ABBC',MI="'Shippori Mincho B1',serif",GO="'Zen Kaku Gothic New',sans-serif";
 const mk=()=>{const o={lines:[],rects:[],circs:[],texts:[]};
  o.t=(x,y,t,c,fs,an,fw,ff)=>{(Array.isArray(t)?t:[t]).forEach((s,i)=>o.texts.push({x,y:y+i*Math.round(fs*1.3),t:s,c:c||TX,fs:fs||12,fw:fw||'700',an:an||'middle',ff:ff||GO}));return o;};
  o.m=(x,y,t,c,fs,an)=>o.t(x,y,t,c,fs,an,'800',MI);
  o.p=(d,c,w,da,f,fo)=>{o.lines.push({d,c:c||GR,w:w||1.5,da:da||'',f:f||'none',fo:fo==null?1:fo});return o;};
  o.r=(x,y,w,h,c,fo,rx,sw,da)=>{o.rects.push({x,y,w,h,c,fo:fo==null?.12:fo,rx:rx==null?10:rx,sw:sw==null?2:sw,da:da||''});return o;};
  o.c=(x,y,r,c,fo,sw,da)=>{o.circs.push({x,y,r,c,fo:fo==null?.12:fo,sw:sw==null?2:sw,da:da||''});return o;};
  o.a=(x1,y1,x2,y2,c,w,da)=>{const a=Math.atan2(y2-y1,x2-x1),h=8;o.p('M'+x1+' '+y1+' L'+x2+' '+y2,c,w||1.8,da);o.p('M'+(x2-h*Math.cos(a-0.45)).toFixed(1)+' '+(y2-h*Math.sin(a-0.45)).toFixed(1)+' L'+x2+' '+y2+' L'+(x2-h*Math.cos(a+0.45)).toFixed(1)+' '+(y2-h*Math.sin(a+0.45)).toFixed(1),c,w||1.8);return o;};
  o.head=(x,y,a,c)=>{const h=8;o.p('M'+(x-h*Math.cos(a-0.45)).toFixed(1)+' '+(y-h*Math.sin(a-0.45)).toFixed(1)+' L'+x+' '+y+' L'+(x-h*Math.cos(a+0.45)).toFixed(1)+' '+(y-h*Math.sin(a+0.45)).toFixed(1),c,1.8);return o;};
  o.box=(x,y,w,h,c,lines,fs,fo)=>{o.r(x,y,w,h,c,fo==null?.14:fo);const L=Array.isArray(lines)?lines:[lines],f=fs||12,lh=Math.round(f*1.3);o.t(x+w/2,y+h/2+f*0.36-(L.length-1)*lh/2,L,TX,f);return o;};
  return o;};
 // ===== 型テンプレート：設計書(spec)を入れると図になる =====
 const TW=(t,fs)=>{let w=0;for(const ch of String(t)){w+=/[\x00-\x7F]/.test(ch)?fs*0.58:fs;}return w;};
 const WR=(t,maxW,fs,maxL)=>{const out=[];let cur='';for(const ch of String(t)){if(TW(cur+ch,fs)>maxW&&cur){out.push(cur);cur=ch;}else cur+=ch;}if(cur)out.push(cur);if(maxL&&out.length>maxL){out.length=maxL;out[maxL-1]=out[maxL-1].slice(0,-1)+'…';}return out;};
 const fitBox=(o,x,y,w,h,c,t,fs,fo)=>{let f=fs||12,L;if(Array.isArray(t)){L=t;while(L.some(s=>TW(s,f)>w-10)&&f>9)f--;}else{let g=f;while(TW(t,g)>w-12&&g>9)g--;if(TW(t,g)<=w-12){f=g;L=[t];}else{L=WR(t,w-12,f);while(L.length*f*1.3>h-4&&f>9){f--;L=WR(t,w-12,f);}}}o.box(x,y,w,h,c,L,f,fo);return o;};
 const head=(o,t,cap)=>{if(t)o.t(16,22,t,TX,12,'start','700');if(cap)o.t(16,212,WR(cap,408,10,1),SB,10,'start','500');};
 const COLS=[TE,BL,OR,YE,PU];
 const TPL={
  // E サイクル：nodes 3〜5、center（任意）
  cycle:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.nodes.length,cx=220,cy=114,rx=150,ry=64;
   const P=s.nodes.map((t,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)];});
   P.forEach(([x,y],i)=>{const [x2,y2]=P[(i+1)%n];const dx=x2-x,dy=y2-y,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;const sx=x+ux*58,sy=y+uy*20,ex=x2-ux*58,ey=y2-uy*20;o.p('M'+sx.toFixed(1)+' '+sy.toFixed(1)+' L'+ex.toFixed(1)+' '+ey.toFixed(1),GR,1.5);o.head(+ex.toFixed(1),+ey.toFixed(1),Math.atan2(ey-sy,ex-sx),GR);});
   P.forEach(([x,y],i)=>fitBox(o,x-56,y-17,112,34,i===0?TE:BL,s.nodes[i],11,i===0?.2:.12));
   if(s.center)o.t(cx,cy+4,WR(s.center,120,12,2),YE,12,'middle','700');return o;},
  // F 中心と周り：items 3〜6、dir in/out
  hub:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.items.length,cx=220,cy=118;const CF=TW(s.center,12)<=82?12:TW(s.center,11)<=82?11:TW(s.center,10)<=82?10:11;const CL=WR(s.center,82,CF,2);
   o.c(cx,cy,44,s.cc||OR,.2);o.t(cx,cy+4-(CL.length-1)*8,CL,s.cc||OR,CF,'middle','700');
   s.items.forEach((t,i)=>{const a=-Math.PI/2+i*2*Math.PI/n,x=cx+Math.cos(a)*150,y=cy+Math.sin(a)*64;
    const sx=cx+Math.cos(a)*48,sy=cy+Math.sin(a)*48,ex=x-Math.cos(a)*54,ey=y-Math.sin(a)*20;
    if(s.dir==='in'){o.p('M'+ex.toFixed(1)+' '+ey.toFixed(1)+' L'+sx.toFixed(1)+' '+sy.toFixed(1),GR,1.3);o.head(+sx.toFixed(1),+sy.toFixed(1),Math.atan2(sy-ey,sx-ex),GR);}else o.p('M'+sx.toFixed(1)+' '+sy.toFixed(1)+' L'+ex.toFixed(1)+' '+ey.toFixed(1),GR,1,'3 3');
    fitBox(o,x-54,y-17,108,34,BL,t,11);});return o;},
  // H 対比：cols 2〜3（h, items）、emph
  contrast:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.cols.length,gap=14,w=(408-gap*(n-1))/n;
   s.cols.forEach((c,i)=>{const x=16+i*(w+gap),em=i===s.emph,col=em?TE:(c.c||GR);o.r(x,34,w,156,col,em?.16:.06);o.t(x+w/2,58,WR(c.h,w-16,14,1),em?TE:TX,14,'middle','800',MI);
    c.items.forEach((t,j)=>o.t(x+w/2,86+j*30,WR(t,w-16,11,2),em?TX:SB,11,'middle',em?'700':'500'));});
   return o;},
  // I 流れ：steps 3〜6 [見出し, 説明]
  flow:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.steps.length,gap=10,w=(408-gap*(n-1))/n,stair=s.style==='stairs';
   s.steps.forEach(([t,d],i)=>{const x=16+i*(w+gap),y=stair?120-i*(70/(n-1||1)):70;const c=i===n-1?TE:(s.warn&&i>=s.warn?OR:BL);fitBox(o,x,y,w,40,c,t,11,i===n-1?.22:.12);if(d)o.t(x+w/2,y+56,WR(d,w,9,2),SB,9,'middle','500');
    if(i<n-1){const ny=stair?120-(i+1)*(70/(n-1||1)):70;o.a(x+w+1,y+20,x+w+gap-1,ny+20,GR,1.3);}});
   if(s.cut)o.t(s.cut[0],s.cut[1],s.cut[2],YE,10,'middle','700');return o;},
  // G 前と後：left/right {h, lines}、ops（任意）
  before:(s)=>{const o=mk();head(o,s.title,s.caption);const ops=s.ops||[];const mid=ops.length?120:60,w=(408-mid)/2;
   [[s.left,16,GR,.06],[s.right,16+w+mid,TE,.16]].forEach(([b,x,c,f])=>{o.r(x,34,w,156,c,f);o.t(x+w/2,60,WR(b.h,w-16,14,1),c===TE?TE:TX,14,'middle','800',MI);b.lines.forEach((t,j)=>o.t(x+w/2,90+j*28,WR(t,w-16,11,2),c===TE?TX:SB,11,'middle',c===TE?'700':'500'));});
   const mx=16+w+mid/2;if(ops.length){ops.forEach((t,j)=>fitBox(o,mx-52,56+j*34,104,28,YE,t,10,.12));}o.a(16+w+6,180,16+w+mid-6,180,YE,1.8);return o;},
  // T 年表：events [年, 出来事]、等間隔
  timeline:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.events.length,x0=50,x1=390;o.p('M20 112 L420 112',GR,1.5);
   s.events.forEach(([y,t],i)=>{const x=n===1?220:x0+i*(x1-x0)/(n-1),c=i===s.hl?OR:TE;o.c(x,112,6,c,1,0).t(x,n>4&&i%2?84:96,String(y),c,n>4?10:11,'middle','700');o.t(x,134+(i%2)*28,WR(t,(x1-x0)/(n-1||1)*1.8,9,2),SB,9,'middle','500');});
   if(s.note)o.t(220,60,WR(s.note,400,11,2),TX,11,'middle','700');return o;},
  // S グラデーション：left/right、marks [位置0〜1, ラベル]
  spectrum:(s)=>{const o=mk();head(o,s.title,s.caption);for(let i=0;i<20;i++){const t=i/19;o.r(20+i*20,80,20,30,s.c2&&t>0.5?s.c2:(s.c1||BL),.1+Math.abs(t-0.5)*.5,0,0);}
   o.t(20,70,s.left,s.c1||BL,13,'start','800',MI).t(420,70,s.right,s.c2||BL,13,'end','800',MI);
   (s.marks||[]).forEach(([p,t],i)=>{const x=20+p*400;o.p('M'+x+' 112 L'+x+' 128',YE,1.5);o.t(x,144+(i%2)*26,WR(t,140,10,2),YE,10,'middle','700');});return o;},
  // D 2×2：x/y軸の名前、cells[左上,右上,左下,右下]、emph
  matrix:(s)=>{const o=mk();head(o,s.title,s.caption);const X=124,Y=34,W=290,H=158;
   s.cells.forEach((t,i)=>{const cx=X+(i%2)*W/2,cy=Y+Math.floor(i/2)*H/2,em=i===s.emph;o.r(cx+2,cy+2,W/2-4,H/2-4,em?TE:GR,em?.22:.06,6,1.2);o.t(cx+W/4,cy+H/4-((WR(t,W/2-20,11,3).length-1)*7)+4,WR(t,W/2-20,11,3),em?TE:SB,11,'middle','700');});
   o.a(X,Y+H+6,X+W,Y+H+6,GR,1.2).t(X+W,Y+H+18,s.x,SB,10,'end','500');o.a(X-6,Y+H,X-6,Y,GR,1.2).t(X-12,Y+10,WR(s.y,104,10,3),SB,10,'end','500');return o;},
  // A 段階：steps [名前, 説明]
  steps:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.steps.length,w=(408-8*(n-1))/n;
   s.steps.forEach(([t,d],i)=>{const x=16+i*(w+8),y=150-i*(100/(n-1||1)),h=196-y;o.r(x,y,w,h,i===n-1?TE:BL,.08+i*.05,6,1.5);o.t(x+w/2,y+20,WR(t,w-8,12,1),i===n-1?TE:BL,12,'middle','800',MI);if(d)o.t(x+w/2,y+36,WR(d,w-8,9,2),SB,9,'middle','500');});return o;},
  // U 網：nodes [x,y,ラベル,強調]、edges [i,j]
  net:(s)=>{const o=mk();head(o,s.title,s.caption);(s.areas||[]).forEach(([x,y,w,h,t,c])=>{o.r(x,y,w,h,c||GR,.06,8,1,'4 4');o.t(x+8,y+16,t,c||SB,10,'start','700');});
   s.edges.forEach(([a,b,da])=>{const [x1,y1]=s.nodes[a],[x2,y2]=s.nodes[b];o.p('M'+x1+' '+y1+' L'+x2+' '+y2,s.ec||TE,1.4,da?'4 3':'');});
   const SG=s.edges.map(([a,b])=>[s.nodes[a][0],s.nodes[a][1],s.nodes[b][0],s.nodes[b][1]]);
   const clash=(x,y,w)=>SG.some(([x1,y1,x2,y2])=>{for(let k=1;k<20;k++){const px=x1+(x2-x1)*k/20,py=y1+(y2-y1)*k/20;if(px>x-1&&px<x+w+1&&py>y-11&&py<y+2)return true;}return false;});
   s.nodes.forEach(([x,y,t,em])=>{o.c(x,y,em?9:6,em?YE:TE,1,0);const w=TW(t,10);const C=[[x,y-14,'middle',x-w/2],[x,y+24,'middle',x-w/2],[x+12,y+4,'start',x+12],[x-12,y+4,'end',x-12-w]];
    const pick=C.find(([cx,cy,an,lx])=>!clash(lx,cy,w)&&lx>2&&lx+w<438)||C[0];o.t(pick[0],pick[1],t,em?YE:TX,10,pick[2],'700');});return o;},
  // W スケール：items [名前, 大きさ]
  scale:(s)=>{const o=mk();head(o,s.title,s.caption);const n=s.items.length;
   s.items.forEach(([t,d],i)=>{const r=6+i*(30/(n-1)),x=40+i*(350/(n-1));o.c(x,110,r,i===0||i===n-1?TE:BL,.18);o.t(x,110+r+18,WR(t,90,10,1),TX,10,'middle','700');if(d)o.t(x,110+r+32,d,SB,9,'middle','500');});
   if(s.loop)o.p('M40 '+(84)+' C120 40 320 40 390 64',YE,1.5,'4 4'),o.t(220,40,s.loop,YE,10,'middle','700');return o;},
  // C 推移：curve 'd'、ラベル
  curve:(s)=>{const o=mk();head(o,s.title,s.caption);o.a(30,196,420,196,GR,1.2).a(30,196,30,30,GR,1.2).t(416,212,s.x||'時間 →',SB,10,'end','500').t(36,38,s.y,SB,10,'start','500');
   (s.lines||[]).forEach(([d,c,da])=>o.p(d,c,2.2,da||''));(s.notes||[]).forEach(([x,y,t,c,an])=>o.t(x,y,WR(t,150,10,2),c||TE,10,an||'middle','700'));return o;},
 };
 // ===== 自動チェック：はみ出し・文字どうしの重なり =====
 const LINT=(o)=>{const P=[];const B=o.texts.filter(t=>t.t).map(t=>{const w=TW(t.t,t.fs),x=t.an==='middle'?t.x-w/2:t.an==='end'?t.x-w:t.x;return {t:t.t,x,y:t.y-t.fs*0.85,w,h:t.fs};});
  B.forEach(b=>{if(b.x<2||b.x+b.w>438||b.y<0||b.y+b.h>220)P.push('はみ出し：'+b.t);});
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a.x<b.x+b.w-1&&b.x<a.x+a.w-1&&a.y<b.y+b.h-1&&b.y<a.y+a.h-1)P.push('重なり：'+a.t+' × '+b.t);}
  const SEG=[];o.lines.forEach(l=>{const m=l.d.match(/[ML]\s*-?[\d.]+\s+-?[\d.]+/g);if(!m||/[QC]/.test(l.d))return;let p=null;m.forEach(k=>{const [x,y]=k.slice(1).trim().split(/\s+/).map(Number);if(k[0]==='L'&&p)SEG.push([p[0],p[1],x,y]);p=[x,y];});});
  const hit=(b,[x1,y1,x2,y2])=>{for(let k=0;k<=20;k++){const x=x1+(x2-x1)*k/20,y=y1+(y2-y1)*k/20;if(x>b.x+1&&x<b.x+b.w-1&&y>b.y+1&&y<b.y+b.h-1)return true;}return false;};
  B.forEach(b=>{if(SEG.some(sg=>hit(b,sg)))P.push('線が文字を通る：'+b.t);});
  return P;};
export { TE, BL, OR, YE, PU, GR, TX, SB, MI, GO, mk, TW, WR, fitBox, TPL, LINT };
