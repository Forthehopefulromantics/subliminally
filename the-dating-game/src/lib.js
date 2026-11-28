// Layout engine: small, declarative block components → HTML using assets/fthr.css classes.
const A = require('./art');
const H5 = n => Array.from({length:n},()=>`<svg viewBox="0 0 100 100"><use href="#i-heart"/></svg>`).join('');
const cb = (c='') => `<span class="cb ${c}"></span>`;

// ---------- blocks ----------
const mk = o => Object.defineProperty(o,'toString',{value:function(){return renderBlock(this)},enumerable:false});
const L = (prompt, o={}) => mk(({t:'L',prompt,...o}));          // writing lines   o:{n,g,tag,hand,dots,grid}
const F = (...f) => mk(({t:'F',f}));                             // field row       f:['Label',['Label',2]]
const CK = (label, items, o={}) => mk(({t:'CK',label,items,...o}));
const HT = (label, o={}) => mk(({t:'HT',label,...o}));           // single heart-rate row
const HG = (rows, o={}) => mk(({t:'HG',rows,...o}));             // group of heart rows
const SL = (label, a, b) => mk(({t:'SL',label,a,b}));
const T  = (cols, rows, o={}) => mk(({t:'T',cols,rows,...o}));
const N  = (kind, text, o={}) => mk(({t:'N',kind,text,...o}));   // kind: edu|hand|fine|imp|rules|body
const BX = (label, inner, o={}) => mk(({t:'BX',label,inner,...o}));
const COL = (a, b, o={}) => mk(({t:'COL',a,b,...o}));
const COL3 = (a,b,c,o={}) => mk(({t:'COL3',a,b,c,...o}));
const PILLS = (list, o={}) => mk(({t:'PILLS',list,...o}));
const RAW = html => mk(({t:'RAW',html}));
const SP = (h=.1) => mk(({t:'SP',h}));
const RULE = (k='') => mk(({t:'RULE',k}));
const H2 = (text, o={}) => mk(({t:'H2',text,...o}));
const STACK = (blocks,o={}) => mk(({t:'STACK',blocks,...o}));

function lines(o){
  const cls = o.n ? `n${o.n}` : '';
  const kind = o.dots?'dots':o.grid?'grid':'';
  return `<div class="lines ${cls} ${kind}"></div>`;
}
function renderBlock(b){
  if (typeof b === 'string') return b;
  if (Array.isArray(b)) return b.map(renderBlock).join('');
  switch (b.t) {
    case 'L': {
      const pr = b.prompt ? `<div class="prompt">${b.tag?`<b>${b.tag}</b>`:''}${b.prompt}${b.hand?`<span class="hand">${b.hand}</span>`:''}</div>` : '';
      return `<div class="wr ${b.n?'':'grow'}" ${b.g?`style="flex:${b.g}"`:''}>${pr}${lines(b)}</div>`;
    }
    case 'F': return `<div class="frow">${b.f.map(x=>{const [l,w]=Array.isArray(x)?x:[x,1];return `<div class="field" style="flex:${w}"><span class="lbl">${l}</span><span class="ln"></span></div>`}).join('')}</div>`;
    case 'CK': return `<div class="wr">${b.label?`<div class="lbl">${b.label}</div>`:''}<ul class="chk ${b.two?'two':''}">${b.items.map(i=>typeof i==='string'?`<li>${cb(b.round?'o':'')}<span>${i}</span></li>`:`<li class="w">${cb(b.round?'o':'')}<span>${i.t}</span><span class="ln"></span></li>`).join('')}</ul></div>`;
    case 'HT': return `<div class="rate"><span class="lbl">${b.label}</span><span class="hearts ${b.sm?'sm':''}">${H5(b.n||5)}</span></div>`;
    case 'HG': return `<div class="wr">${b.rows.map(r=>{const [l,sub]=Array.isArray(r)?r:[r];return `<div class="rate"><span><span class="lbl">${l}</span>${sub?`<span class="fine" style="margin-left:.06in">${sub}</span>`:''}</span><span class="hearts ${b.sm?'sm':''}">${H5(5)}</span></div>`}).join('')}</div>`;
    case 'SL': return `<div class="wr"><div class="lbl">${b.label}</div><div class="slider"><span>${b.a}</span><span class="tr"></span><span>${b.b}</span></div></div>`;
    case 'T': {
      const rows = typeof b.rows==='number' ? Array.from({length:b.rows},()=>null) : b.rows;
      const head = `<tr>${b.cols.map((c,i)=>`<th ${b.w&&b.w[i]?`style="width:${b.w[i]}"`:''}>${c}</th>`).join('')}</tr>`;
      const body = rows.map((r,ri)=>`<tr>${b.cols.map((c,i)=>{ const v = r && Array.isArray(r) ? r[i] : (r && i===0 ? r : '');
        return (b.rl && i===0 && v) ? `<td class="rl">${v}</td>` : `<td>${v||''}</td>`;}).join('')}</tr>`).join('');
      return `<table class="tbl ${b.cls||''}">${head}${body}</table>`;
    }
    case 'N': {
      const x = b.text;
      if (b.kind==='edu')  return `<div class="edu" ${b.review?'data-review="1"':''}><span class="lbl">${b.label||'Field Notes'}</span><div class="body">${x}</div></div>`;
      if (b.kind==='hand') return `<div class="note-hand" style="${b.style||''}">${x}</div>`;
      if (b.kind==='fine') return `<div class="fine">${x}</div>`;
      if (b.kind==='imp')  return `<div class="important"><span class="lbl">${b.label||'Important'}</span><div class="body sm" style="margin-top:.03in">${x}</div></div>`;
      if (b.kind==='rules')return `<div class="rules"><span class="lbl">${b.label||'The Rules'}</span><div class="body">${x}</div></div>`;
      return `<div class="body ${b.sm?'sm':''}">${x}</div>`;
    }
    case 'BX': {
      const inner = typeof b.inner==='string'||Array.isArray(b.inner)||(b.inner&&b.inner.t) ? renderBlock(b.inner) : (b.inner? '': '');
      const style = b.h ? `style="height:${b.h}in;flex:none"` : (b.g?`style="flex:${b.g}"`:'');
      return `<div class="box ${b.cls||''} ${b.grow?'grow':''}" ${style}>${b.label?`<span class="lbl">${b.label}</span>`:''}${inner}</div>`;
    }
    case 'COL': return `<div class="cols2 ${b.top?'top':''} ${b.grow?'grow':''}" ${b.style?`style="${b.style}"`:''}><div class="col grow">${renderBlock(b.a)}</div><div class="col grow">${renderBlock(b.b)}</div></div>`;
    case 'COL3': return `<div class="cols3 ${b.top?'top':''} ${b.grow?'grow':''}"><div class="col grow">${renderBlock(b.a)}</div><div class="col grow">${renderBlock(b.b)}</div><div class="col grow">${renderBlock(b.c)}</div></div>`;
    case 'STACK': return `<div class="col ${b.grow?'grow':''}" style="${b.g?`flex:${b.g};`:''}${b.gap!=null?`gap:${b.gap}in`:''}">${renderBlock(b.blocks)}</div>`;
    case 'PILLS': return `<div class="wr">${b.label?`<div class="lbl">${b.label}</div>`:''}<div class="pills">${b.list.map(p=>`<span class="pill">${p}</span>`).join('')}</div></div>`;
    case 'RAW': return b.html;
    case 'SP': return `<div class="sp" style="height:${b.h}in"></div>`;
    case 'RULE': return b.k==='dbl'?`<div class="hr dbl"></div>`:b.k==='deco'?`<div class="deco-rule">${A.use('i-heart','')}</div>`:`<div class="hr"></div>`;
    case 'H2': return `<div class="${b.cls||'h2'}">${b.text}</div>`;
    default: throw new Error('unknown block '+b.t);
  }
}

// ---------- page chrome ----------
const SECTIONS = [
  {k:'P', roman:'',    name:'Prologue',                title:'Before You <i>Play</i>',            sub:'Establishing your intentions',            theme:'th-cream', motif:'prologue', label:'PROLOGUE',  start:1,  len:4},
  {k:'I', roman:'I',   name:'The Mirror',              title:'The <i>Mirror</i>',                 sub:'Self-awareness, accountability & readiness', theme:'th-merlot',motif:'mirror',   label:'SECTION I', start:5,  len:24},
  {k:'II',roman:'II',  name:'Terms & Conditions',      title:'Terms &amp; <i>Conditions</i>',     sub:'Standards, boundaries & reciprocity',     theme:'th-ink',   motif:'contract', label:'SECTION II',start:29, len:16},
  {k:'III',roman:'III',name:'The Projects',            title:'The <i>Projects</i>',               sub:'Former loves, situationships & repeating patterns', theme:'th-lip', motif:'archive', label:'SECTION III',start:45,len:18},
  {k:'IV',roman:'IV',  name:'The Dream',               title:'The <i>Dream</i>',                  sub:'A realistic, meaningful vision of partnership', theme:'th-blush', motif:'dream', label:'SECTION IV',start:63, len:12},
  {k:'V', roman:'V',   name:'Written in the Stars',    title:'Written in the <i>Stars</i>',       sub:'Astrology as an optional, symbolic tool', theme:'th-deep',  motif:'stars',    label:'SECTION V', start:75, len:12},
  {k:'VI',roman:'VI',  name:'The Playing Field',       title:'The Playing <i>Field</i>',          sub:'Dating intentionally, staying yourself',  theme:'th-merlot',motif:'field',    label:'SECTION VI',start:87, len:10},
  {k:'VII',roman:'VII',name:'The Little Black Book',   title:'The Little <i>Black Book</i>',      sub:'Eight profiles, forty-eight dates, one honest record', theme:'th-ink', motif:'book', label:'SECTION VII',start:97,len:64},
  {k:'VIII',roman:'VIII',name:'The Emotional Courtroom',title:'The Emotional <i>Courtroom</i>',   sub:'Feelings, evidence, accountability & repair', theme:'th-merlot', motif:'court', label:'SECTION VIII',start:161,len:16},
  {k:'IX',roman:'IX',  name:'Game Over?',              title:'Game <i>Over?</i>',                 sub:'Rejection, closure, grief & beginning again', theme:'th-blush', motif:'over', label:'SECTION IX',start:177,len:12},
  {k:'X', roman:'X',   name:'The Endgame',             title:'The <i>Endgame</i>',                sub:'Commitment, sustainable love & building together', theme:'th-lip', motif:'end', label:'SECTION X', start:189,len:12},
  {k:'E', roman:'',    name:'To the Hopeful Romantic', title:'To the Hopeful <i>Romantic</i>',    sub:'Letters, promises & unwritten love stories', theme:'th-cream', motif:'epilogue', label:'EPILOGUE', start:201,len:8}
];
const secOf = n => SECTIONS.find(s=>n>=s.start && n<s.start+s.len);
const TAB = ['P','I','II','III','IV','V','VI','VII','VIII','IX','X','E'];
const TABL = ['♡','I','II','III','IV','V','VI','VII','VIII','IX','X','E'];

function chrome(n, inner, o={}) {
  const sec = secOf(n); const side = n%2 ? 'recto':'verso';
  const dark = !!o.dark;
  const rh = dark ? '' : (side==='recto'
      ? `<div class="runhead"><span>The Dating Game</span><span>${sec.name}</span></div>`
      : `<div class="runhead"><span>${sec.name}</span><span>For the Hopeful Romantics</span></div>`);
  const folio = (dark||o.nofolio) ? '' : `<div class="folio">${side==='verso'?A.use('i-heart','')+n:n+A.use('i-heart','')}</div>`;
  const fine = (!dark && o.fine) ? `<div class="finep">${o.fine}</div>` : '';
  const tabs = `<nav class="tabs">${SECTIONS.map((s,i)=>`<a href="#p${s.start}" class="${s.k===sec.k?'on':''}">${TABL[i]}</a>`).join('')}</nav>`;
  return `<section class="page ${side} ${dark?'dark '+(o.theme||''):''} ${o.cls||''}" id="p${n}" data-page="${n}" data-sec="${sec.k}" data-tpl="${o.tpl||''}">${rh}${inner}${folio}${fine}${tabs}</section>`;
}
const pg = (blocks, extra='') => `<div class="pg ${extra}">${renderBlock(blocks)}</div>`;

function head(o) { // kicker + title + sub
  return `<div class="col" style="gap:.07in;flex:none">
    <div class="kicker">${o.kicker}</div>
    <div class="h1 ${o.size||''}">${o.title}</div>
    ${o.sub?`<div class="sub">${o.sub}</div>`:''}
  </div>`;
}

// ---------- standard templates ----------
function worksheet(n, ex, o={}) {
  const sec = secOf(n);
  const k = `${ex.kick || ('Exercise '+(ex.no||''))} · ${sec.name}`;
  const parts = [ head({kicker:ex.kicker||k, title:ex.title, sub:ex.sub, size:ex.size}) ];
  if (ex.rules) parts.push(N('rules', ex.rules, {label:ex.rulesLabel}));
  const inner = `<div class="pg">${parts.join('')}${renderBlock(ex.blocks)}</div>`;
  return chrome(n, inner, {fine:ex.fine, cls:ex.cls, tpl:o.tpl||ex.id});
}

function divider(n, s, exList) {
  const art = A.art[s.motif];
  const sub = s.sub;
  const sectionExCount = exList ? exList.length : '';
  const inner = `<div class="dv" style="color:var(--dv-ac)"><div class="frame"></div>
    <div class="sec">${s.label}</div>
    ${s.roman?`<div class="num">${s.roman}</div>`:`<div class="num" style="font-size:44pt;margin-top:.2in">${A.use('i-heart','').replace('<svg','<svg style="width:.55in;height:.55in;fill:currentColor"')}</div>`}
    <div class="art">${art}</div>
    <div class="ttl">${s.title}</div>
    <div class="sbt">${sub}</div>
    ${s.dq?`<div class="dq">&ldquo;${s.dq}&rdquo;</div>`:''}
    <div class="pgs">pp. ${s.start}–${s.start+s.len-1}${exList?` &nbsp;·&nbsp; ${exList.length} exercises`:''}</div></div>`;
  return chrome(n, inner, {dark:true, theme:s.theme, tpl:'divider-'+s.k, nofolio:true});
}

function opener(n, s, d, exList) {
  const toc = exList.map(e=>`<div style="display:flex;gap:.06in;align-items:baseline;font:400 10.5pt/1.2 var(--f-serif)"><span style="font:italic 600 9pt var(--f-display);color:var(--lipstick);width:.2in">${String(e.no).padStart(2,'0')}</span><span>${e.title}</span><span style="flex:1;border-bottom:.5pt dotted var(--gold);height:.08in"></span><span style="color:var(--merlot);font-style:italic">${e.page}</span></div>`).join('');
  const inner = `<div class="pg" style="gap:.14in">
    ${head({kicker:`${s.label.charAt(0)+s.label.slice(1).toLowerCase()} · opening`, title:s.title, size:'sm'})}
    <div class="col" style="gap:.08in"><div class="h3">${d.essayTitle}</div><div class="body lead">${d.essay.map(p=>`<p>${p}</p>`).join('')}</div></div>
    <div class="op-q"><div class="quote">&ldquo;${d.quote}&rdquo;<small>${d.quoteBy||'— For the Hopeful Romantics'}</small></div></div>
    ${N('edu', d.edu, {label:d.eduLabel||'Field Notes', review:d.review})}
    ${d.extra?renderBlock(d.extra):''}
    <div class="col grow" style="gap:.035in;justify-content:flex-end"><div class="lbl" style="margin-bottom:.03in">In this section</div>${toc}</div>
  </div>`;
  return chrome(n, inner, {fine:d.fine, tpl:'opener', cls:d.cls});
}

function closing(n, s, d, o={}) {
  const inner = `<div class="pg" style="gap:.14in">
    ${head({kicker:`Closing reflection · ${s.name}`, title:d.title||'Closing <i>Reflection</i>', sub:d.sub})}
    ${d.intro?N('body',d.intro):''}
    ${d.blocks.map(renderBlock).join('')}
    ${d.sign===false?'':`<div class="frow" style="align-items:flex-end;flex:none"><div class="field"><span class="lbl">Signed</span><span class="ln"></span></div><div class="field" style="flex:.55"><span class="lbl">Date</span><span class="ln"></span></div><div style="flex:none">${A.waxSeal('FTHR').replace('<svg','<svg width="54" height="54"')}</div></div>`}
  </div>`;
  return chrome(n, inner, {fine:d.fine, tpl:'closing'});
}

function intermission(n, s, d) {
  const st = d.stickers.map((x,i)=>`<div class="sticker ${['','gold','red'][i%3]}" style="--r:${[-7,5,-3,8,-6,4][i%6]}deg">${A.use(x.i||'i-heart','')}${x.t}</div>`).join('');
  const inner = `<div class="pg" style="align-items:center;justify-content:center;text-align:center;gap:.22in">
    <div class="cap" style="color:var(--gold)">${d.over||'a romantic intermission'}</div>
    <div class="deco-rule" style="width:100%">${A.use('i-star','')}</div>
    <div class="quote" style="font-size:25pt;line-height:1.14;max-width:4.6in">&ldquo;${d.quote}&rdquo;</div>
    <div class="deco-rule" style="width:100%">${A.use('i-star','')}</div>
    <div class="body" style="max-width:4.1in;font-style:italic;color:var(--ink-70)">${d.line||''}</div>
    <div class="lbl" style="margin-top:.12in">Achievement stickers · peel, place, be proud</div>
    <div style="display:flex;gap:.18in;flex-wrap:wrap;justify-content:center">${st}</div>
    ${d.extra?renderBlock(d.extra):''}
  </div>`;
  return chrome(n, inner, {fine:d.fine, tpl:'intermission', cls:'nofr'});
}

function freewrite(n, s, d) {
  const inner = `<div class="pg" style="gap:.12in">
    ${head({kicker:d.kicker||`Marginalia · ${s.name}`, title:d.title, sub:d.sub, size:'xs'})}
    ${d.hand?`<div class="note-hand">${d.hand}</div>`:''}
    <div class="lines ${d.style||''}" style="flex:1"></div>
  </div>`;
  return chrome(n, inner, {fine:d.fine, tpl:'freewrite'});
}

function monthly(n, s, d) {
  const days = Array.from({length:31},(_,i)=>`<span class="cb o" style="width:.14in;height:.14in"></span>`).join('');
  const inner = `<div class="pg" style="gap:.13in">
    ${head({kicker:`Monthly accountability · ${s.name}`, title:d.title||'Monthly <i>Accountability</i>', sub:d.sub||'A tender audit of the last thirty days. No grades. Only evidence.'})}
    <div class="frow" style="flex:none">${['Month','Year'].map(l=>`<div class="field"><span class="lbl">${l}</span><span class="ln"></span></div>`).join('')}<div class="field" style="flex:2"><span class="lbl">Current mood in one word</span><span class="ln"></span></div></div>
    ${d.blocks.map(renderBlock).join('')}
  </div>`;
  return chrome(n, inner, {fine:d.fine, tpl:'monthly'});
}

module.exports = { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, pg, head, worksheet, divider, opener, closing, intermission, freewrite, monthly, SECTIONS, secOf, TAB, A, H5, cb, lines };
