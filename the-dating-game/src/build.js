#!/usr/bin/env node
// Builds every HTML view, the SVG asset kit and the generated docs from the single page plan.
const fs = require('fs'), path = require('path');
const B = require('./book');
const A = require('./art');
const { plan, build, toc, EX, D, SECTIONS, strip, lib } = B;
const ROOT = path.join(__dirname,'..');
const out = (p,s)=>{ fs.mkdirSync(path.dirname(path.join(ROOT,p)),{recursive:true}); fs.writeFileSync(path.join(ROOT,p),s); };

const pages = {}; for (let n=1;n<=208;n++) pages[n]=build(n);
const tplOf = h => (h.match(/data-tpl="([^"]*)"/)||[])[1]||'';
const shell = (title, bodyClass, inner, css='../assets/fthr.css') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="stylesheet" href="${css}"></head><body class="screen ${bodyClass}">${A.sprite()}${inner}</body></html>`;
const stack = ns => ns.map(n=>pages[n]).join('\n');
const spreadHTML = ns => { // ns = [left,right] or [single]
  if (ns.length===1) return `<div class="solo">${pages[ns[0]]}</div>`;
  return `<div class="spread">${ns.map(n=>pages[n]).join('')}</div>`; };
const allSpreads = () => { const out=[`<div class="solo" style="margin-left:7in">${pages[1]}</div>`]; for(let n=2;n<208;n+=2) out.push(spreadHTML([n,n+1])); out.push(`<div class="solo" style="margin-right:7in">${pages[208]}</div>`); return out.join('\n'); };

// ---------- views ----------
const all = Array.from({length:208},(_,i)=>i+1);
out('build/book.html', shell('The Dating Game · all 208 pages','', stack(all)));
out('build/book-print.html', shell('The Dating Game · print proof','print', stack(all)));
out('build/book-digital.html', shell('The Dating Game · digital (Goodnotes) edition','digital', stack(all)));
out('build/book-spreads.html', shell('The Dating Game · spreads','', allSpreads()));
SECTIONS.forEach((s,i)=>{ const ns=Array.from({length:s.len},(_,j)=>s.start+j); const slug=`${String(i).padStart(2,'0')}-${s.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`;
  out(`build/sections/${slug}.html`, shell(`${s.label} · ${s.name}`,'', stack(ns),'../../assets/fthr.css')); s.slug=slug; });

// ---------- gallery of unique templates (dividers + every distinct worksheet layout) ----------
const seen = new Set(), gal = [];
for (let n=1;n<=208;n++){ const t=tplOf(pages[n]); if (!seen.has(t)){ seen.add(t); gal.push({n,t}); } }
// prologue divider (not part of the 208 count: used if front matter / endpaper is added)
const prologueDiv = lib.divider(1, {...SECTIONS[0], dq:strip(D.P.dq)}, []).replace('id="p1"','id="p-prologue-divider"').replace('data-page="1"','data-page="—"');
const galHTML = [`<div style="max-width:7in;color:var(--ink);font:italic 13pt var(--f-serif)">Gallery of <b>${gal.length+1}</b> unique page templates. Every chapter divider, every distinct worksheet layout. Each page shows its page number and template ID in the caption.</div>`];
const cap = (n,t)=>`<div class="cap" style="width:7in;color:var(--ink)">p. ${n} · ${t}</div>`;
galHTML.push(cap('—','divider-P (Prologue; not in the 208, use as endpaper/half-title)'),prologueDiv);
gal.forEach(g=>galHTML.push(cap(g.n,g.t),pages[g.n]));
out('build/gallery.html', shell('The Dating Game · unique templates','', galHTML.join('\n')));

// ---------- curated sample spreads ----------
const SAMPLE = [[2,3],[8,9],[32,33],[48,49],[100,101],[164,165],[193,194],[66,67],[84,85],[202,203]];
out('build/sample-spreads.html', shell('The Dating Game · sample spreads','', SAMPLE.map(s=>spreadHTML(s)).join('\n')));

// ---------- hub ----------
const hub = `<!doctype html><html><head><meta charset="utf-8"><title>The Dating Game · FTHR · prototype hub</title><link rel="stylesheet" href="../assets/fthr.css"><style>body{padding:.6in;max-width:7.5in;margin:auto;background:var(--parchment)}a{color:var(--lipstick)}li{margin:.05in 0;font:400 12.5pt var(--f-serif)}</style></head><body><div class="kicker">For the Hopeful Romantics</div><div class="h1">The Dating Game <i>· prototype hub</i></div><p class="sub">A Hopeful Romantic’s Guide to Unf*cking Your Love Life</p><div class="hr dbl" style="margin:.2in 0"></div>
<ul><li><a href="../design-system/design-system.html">Design system</a> — palette, type, spacing, components</li><li><a href="gallery.html">Gallery of unique templates</a> — every divider and worksheet</li><li><a href="sample-spreads.html">Sample two-page spreads</a></li><li><a href="book-spreads.html">All 208 pages as spreads</a></li><li><a href="book.html">All 208 pages (single column)</a></li><li><a href="book-digital.html">Digital edition view (section tabs)</a></li>${SECTIONS.map(s=>`<li style="margin-left:.3in"><a href="sections/${s.slug}.html">${s.label} · ${s.name}</a> (pp. ${s.start}–${s.start+s.len-1})</li>`).join('')}</ul></body></html>`;
out('build/index.html', hub);

// ---------- SVG asset kit (editable vectors for Canva) ----------
const fix = s => s.replace(/currentColor/g,'#B69860').replace(/var\(--dv-bg,\s*(#[0-9A-Fa-f]{6})\)/g,'$1').replace(/var\(--dv-bg\)/g,'#671D35');
A.motifs.forEach((m,i)=>out(`assets/svg/divider-art-${String(i).padStart(2,'0')}-${m}.svg`, fix(A.art[m])));
out('assets/svg/wax-seal.svg', A.waxSeal('FTHR')); out('assets/svg/wax-seal-merlot.svg', A.waxSeal('FTHR',{fill:'#8B2848',deep:'#4A1224',text:'#F8EFDF'}));
out('assets/svg/natal-wheel.svg', A.wheel()); out('assets/svg/mirror-frame.svg', A.mirrorFrame()); out('assets/svg/envelope.svg', A.envelope()); out('assets/svg/lady-justice.svg', A.ladyJustice()); out('assets/svg/rose-line.svg', A.roseLine());
const heartSvg = (fill,stroke)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${A.HEART}" fill="${fill}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/></svg>`;
out('assets/svg/heart-outline.svg', heartSvg('none','#B92B42')); out('assets/svg/heart-filled.svg', heartSvg('#B92B42','#B92B42'));
['star','moon','spade','club','diamond','lips','rose','flag','key','scale','sun','rising'].forEach(id=>{ const vb=id==='lips'?'0 0 100 64':'0 0 100 100'; const m=A.sprite().match(new RegExp(`<symbol id="i-${id}"[^>]*>([\\s\\S]*?)</symbol>`)); if(m) out(`assets/svg/icon-${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="#B92B42" color="#B92B42">${m[1].replace(/currentColor/g,'#B92B42')}</svg>`); });

// ---------- docs: page map ----------
const decode = s => s.replace(/&amp;/g,'&').replace(/&rsquo;/g,'’').replace(/&lsquo;/g,'‘').replace(/&ldquo;/g,'“').replace(/&rdquo;/g,'”').replace(/&nbsp;/g,' ').replace(/&mdash;/g,'—').replace(/&ndash;/g,'–').replace(/&hellip;/g,'…').replace(/&#(\d+);/g,(_,c)=>String.fromCharCode(c)).replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const toText = html => { let h=html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<nav class="tabs">[\s\S]*?<\/nav>/g,'').replace(/<div class="runhead">[\s\S]*?<\/div>(?=<)/,'')
  .replace(/<(br)\s*\/?>/g,'\n').replace(/<\/(td|th)>/g,' | ').replace(/<\/?(div|p|li|tr|h\d|table|ul|ol|section|thead|tbody)\b[^>]*>/g,'\n').replace(/<[^>]+>/g,'');
  return decode(h).split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(l=>l&&l!=='|').join('\n'); };
const label = n => { const p=plan[n], s=B.secOf(n); switch(p.k){
  case 'divider': return `Section divider · ${s.title.replace(/<[^>]+>/g,'')}`; case 'opener': return 'Opening essay · quote · field notes · contents'; case 'inter': return 'Romantic intermission · quote · stickers'; case 'closing': return 'Closing reflection';
  case 'free': return D[s.k].free.title.replace(/<[^>]+>/g,'')+' (free-write)'; case 'monthly': return 'Monthly accountability reflection'; case 'profile': return `Romantic Profile ${p.pk} of 8`; case 'debrief': return `Date Debrief · profile ${p.pk}, date ${p.d} of 6`;
  case 'ex': { const e=EX[p.id]; const t=B.TT[p.id]?strip(B.TT[p.id]):B.exTitle(p.id); return e.pages&&e.pages.length>1?`${t} (${p.part+1}/${e.pages.length})`:t; } } };
const motifOf = s => ({P:'Board-game rules · playing cards',I:'Antique mirror · handwritten annotations',II:'Contracts · fine print · wax seals',III:'Case files · confidential stamps · receipts · Polaroids',IV:'Mood boards · letters · ribbons',V:'Celestial maps · moon phases · gold line art',VI:'Playing cards · game boards',VII:'Little black book · address book · Polaroids',VIII:'Lady Justice · scales · exhibits · verdict stamps',IX:'Torn letters · dried roses · closing folders',X:'Vows · ribbons · shared calendars',E:'Sealed envelopes · letters · parchment'})[s];
const rows = []; const json = [];
for (let n=1;n<=208;n++){ const s=B.secOf(n), t=tplOf(pages[n]); const side=n%2?'R':'L'; const spread = n===1?'1':(n%2===0?`${n}–${n+1}`:`${n-1}–${n}`);
  rows.push(`| ${n} | ${side} | ${spread===String(n)?'—':spread} | ${s.k} | \`${t}\` | ${label(n)} |`); json.push({page:n,side:n%2?'recto':'verso',spread:spread,section:s.k,sectionName:s.name,template:t,content:label(n)}); }
let pm = `# The Dating Game · Page-by-page map (208 pp.)\n\n> Generated from \`src/book.js\` — the same plan that renders the proof. Edit the plan, rebuild, and this table updates.\n\n**Trim** 7 × 10 in · **Pages** 208 (13 × 16-page signatures) · **R** = recto (odd, right-hand) · **L** = verso (even, left-hand). Every section opens on a recto.\n\n## Section totals\n\n| Section | Pages | Count | Visual motif |\n|---|---|---|---|\n`;
SECTIONS.forEach(s=>pm+=`| ${s.label} · ${s.name} | ${s.start}–${s.start+s.len-1} | ${s.len} | ${motifOf(s.k)} |\n`);
pm += `| **Total** | 1–208 | **${SECTIONS.reduce((a,s)=>a+s.len,0)}** | |\n\n## Page table\n\n| Pg | Side | Spread | Sec | Template ID | Content |\n|---:|:-:|:-:|:-:|---|---|\n${rows.join('\n')}\n`;
out('docs/page-map.md', pm); out('docs/page-map.json', JSON.stringify(json,null,1));

// ---------- docs: copy deck (exact on-page copy) ----------
let cd = `# The Dating Game · Copy deck (exact on-page copy)\n\n> **Generated from the rendered pages**, so this is precisely what the layouts contain: section essays, quotes, field notes, instructions, prompts, field labels, fine print and closing reflections. Lines starting with **|** are table rows (columns separated by \`|\`). Repeating templates (Profiles ×8, Date Debriefs ×48, second Case File / Courtroom copies) are printed once, with their repeat count.\n>\n> Items marked **[PRO REVIEW]** contain psychology, astrology, safety or grief content that must be reviewed by a qualified professional before print. See \`docs/review-flags.md\`.\n\n`;
const seenTpl = {}; let lastSec='';
for (let n=1;n<=208;n++){ const s=B.secOf(n), t=tplOf(pages[n]);
  if (s.k!==lastSec){ cd += `\n---\n\n# ${s.label} · ${s.name}\n\n`; lastSec=s.k; }
  if (['profile','debrief'].includes(plan[n].k)||/^(casefile|courtroom)/.test(t)){ if (seenTpl[t]){ seenTpl[t]++; continue; } seenTpl[t]=1; }
  const flag = pages[n].includes('data-review')?' **[PRO REVIEW]**':'';
  cd += `### Page ${n} — ${label(n)}${flag}  \n\`${t}\`\n\n${toText(pages[n]).split('\n').map(l=>'> '+l).join('\n')}\n\n`; }
cd += `\n---\n\n**Repeats:** Romantic Profile ×${seenTpl.profile}, Date Debrief ×${seenTpl.debrief} (pre-numbered 1–6 per profile).\n`;
out('docs/copy-deck.md', cd);

// ---------- docs: review flags ----------
const flagged = []; for (let n=1;n<=208;n++) if (pages[n].includes('data-review')) flagged.push(n);
out('docs/review-flags.md', `# Content that needs professional review before print\n\nNo research, statistics, clinical instruments or scientific claims have been invented. Where a page touches psychology, astrology, safety or grief it is flagged here (and tagged \`data-review\` in the HTML; add \`?\` … or add class \`showreview\` to <body> to outline them on screen).\n\n## Pages carrying a review tag\n\n${flagged.map(n=>`- **p. ${n}** — ${label(n)}`).join('\n')}\n\n## Review checklist by discipline\n\n### Licensed clinician (couples / trauma-informed)\n- **Attachment vocabulary** (pp. 12–13): terms are used as everyday vocabulary, with “tendencies, not types” framing. Confirm wording and that nothing reads as a diagnosis or assessment.\n- **“Romantic Shadow”** (p. 11): depth-psychology metaphor; confirm it is framed as metaphor only.\n- **Intuition or Anxiety?** (p. 167) and **Projection Detector** (p. 166): rough heuristics; confirm tone and the “not a diagnostic tool” note.\n- **Courtroom “Important note”** (pp. 163, 165): wording on accountability vs. mistreatment; confirm trauma-informed phrasing.\n- **Romantic Obituary / Game Over? opener** (pp. 178, 185): grief language; confirm gentle-note wording and crisis guidance.\n- **Boundaries or Control?** answer key (p. 38), **Conflict Resolution Plan** safety clause (p. 198).\n\n### Safety / DV advocate\n- **Dating Safety Plan** (p. 95), **Red Flag Registry** (p. 34), **Rules of the Court** (p. 163): confirm no victim-blaming language and add vetted regional hotlines (placeholders marked \`[Insert vetted regional resources before print]\`).\n- Prologue fine print (p. 1) crisis line placeholder.\n\n### Astrologer (for tradition accuracy) + editor\n- **Section V** (pp. 75–86): the traditional symbolic meanings of Sun, Moon, Rising, Mercury, Venus, Mars, Saturn, the Seventh House, elements and signs. The disclaimer that astrology is not scientifically validated, and that no placement is “bad,” must stay on pp. 76 and 83.\n\n### Legal / publishing\n- Copyright page, trademark and ISBN (not yet placed; see README “open decisions”).\n- QR placeholders (pp. 1, 208): add final URLs.\n- Fonts are SIL OFL (free for commercial print).\n\n## Editorial guardrails already built in\n1. Every evaluation of a partner has a mirror prompt for the reader.\n2. Ratings (hearts) describe the reader’s experience, never a person’s worth.\n3. No diagnostic labels: flags describe observable behavior.\n4. Astrology: optional, symbolic, no sign is incompatible/toxic.\n5. “Accountability without self-blame” notes recur wherever reflection on one’s own role appears.\n`);
console.log('built', Object.keys(pages).length, 'pages;', gal.length+1, 'unique templates; flagged pages:', flagged.length);
fs.writeFileSync(path.join(ROOT,'build/.gallery.json'), JSON.stringify(gal));
{ const f=path.join(ROOT,'design-system/design-system.html'); let h=fs.readFileSync(f,'utf8'); h=h.replace(/<svg width="0"[\s\S]*?<\/defs><\/svg>/,''); h=h.replace('<body>','<body>'+A.sprite()); fs.writeFileSync(f,h); }
