// FTHR illustration library — every motif is plain SVG (paths, circles, text-free except stamps)
// so each can be exported to assets/svg/*.svg and dropped into Canva as an editable vector.
const C = { merlot:'#671D35', lip:'#B92B42', blush:'#EAB0C0', cream:'#F8EFDF', gold:'#B69860', ink:'#30232A' };
const sw = (w=1.6)=>`fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const svg = (vb, inner, extra='') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${inner}</svg>`;

// ---------- geometry helpers ----------
const scallop = (cx,cy,r,n,amp)=>{ let d=''; for(let i=0;i<=n*2;i++){ const a=i/(n*2)*Math.PI*2; const rr=r+(i%2?amp:-amp*.4);
  d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1);} return d+'Z'; };
const scallopSmooth = (cx,cy,r,n,amp)=>{ let d='';const pts=720/n; for(let i=0;i<=n*24;i++){const a=i/(n*24)*Math.PI*2;const rr=r+Math.sin(a*n)*amp;
  d+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+' '+(cy+Math.sin(a)*rr).toFixed(1);} return d+'Z'; };
const star4 = (x,y,r)=>`<path d="M${x} ${y-r}C${x+r*.08} ${y-r*.3} ${x+r*.3} ${y-r*.08} ${x+r} ${y}C${x+r*.3} ${y+r*.08} ${x+r*.08} ${y+r*.3} ${x} ${y+r}C${x-r*.08} ${y+r*.3} ${x-r*.3} ${y+r*.08} ${x-r} ${y}C${x-r*.3} ${y-r*.08} ${x-r*.08} ${y-r*.3} ${x} ${y-r}Z" fill="currentColor" stroke="none"/>`;
const HEART = 'M50 90C20 66 6 49 6 32 6 18 17 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 17-14 34-44 58z';
const heartAt = (x,y,s,extra=sw(1.6))=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="${HEART}" ${extra}/></g>`;

// ---------- symbol sprite (inline once per HTML document) ----------
const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="i-heart" viewBox="0 0 100 100"><path d="${HEART}" stroke-linejoin="round"/></symbol>
<symbol id="i-star" viewBox="0 0 100 100"><path d="M50 4C53 30 70 47 96 50 70 53 53 70 50 96 47 70 30 53 4 50 30 47 47 30 50 4z"/></symbol>
<symbol id="i-moon" viewBox="0 0 100 100"><path d="M62 8A42 42 0 1 0 92 66 34 34 0 1 1 62 8z"/></symbol>
<symbol id="i-spade" viewBox="0 0 100 100"><path d="M50 6C70 30 92 42 92 62c0 14-10 22-21 22-7 0-13-4-16-9 1 10 5 17 13 21H32c8-4 12-11 13-21-3 5-9 9-16 9C18 84 8 76 8 62 8 42 30 30 50 6z"/></symbol>
<symbol id="i-club" viewBox="0 0 100 100"><circle cx="50" cy="28" r="21"/><circle cx="26" cy="62" r="21"/><circle cx="74" cy="62" r="21"/><path d="M43 58l-5 38h24l-5-38z"/></symbol>
<symbol id="i-diamond" viewBox="0 0 100 100"><path d="M50 4l36 46-36 46-36-46z"/></symbol>
<symbol id="i-lips" viewBox="0 0 100 64"><path d="M6 31C19 17 34 11 44 16c3 2 5 4 6 4s3-2 6-4c10-5 25 1 38 15-14 3-28 5-44 5S20 34 6 31z"/><path d="M6 32c16 4 28 6 44 6s28-2 44-6c-8 17-26 28-44 28S14 49 6 32z"/></symbol>
<symbol id="i-rose" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M50 50m-5 0a5 5 0 1 1 10 0a10 10 0 1 1-20 0a15 15 0 1 1 30 0a20 20 0 1 1-40 0a25 25 0 1 1 50 0a30 30 0 1 1-60 0"/><path d="M20 30c-6 8-8 18-4 28M80 28c8 8 10 20 6 30"/></g></symbol>
<symbol id="i-flag" viewBox="0 0 100 100"><path d="M22 96V8" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M26 12h62L72 32l16 20H26z"/></symbol>
<symbol id="i-key" viewBox="0 0 100 100"><circle cx="30" cy="34" r="20" fill="none" stroke="currentColor" stroke-width="8"/><path d="M44 48l44 44M70 74l10-10M82 86l8-8" stroke="currentColor" stroke-width="8" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-scale" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M50 12v76M30 90h40M14 28l72-6M14 28L4 58h20zM86 22l-10 30h20z"/><path d="M4 58a10 10 0 0 0 20 0M76 52a10 10 0 0 0 20 0"/></g></symbol>
<symbol id="i-check" viewBox="0 0 100 100"><path d="M18 54l22 22 42-52" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="i-sun" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><circle cx="50" cy="50" r="17"/><path d="M50 8v14M50 78v14M8 50h14M78 50h14M20 20l10 10M70 70l10 10M80 20L70 30M30 70L20 80"/></g></symbol>
<symbol id="i-rising" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8 66h84M26 66a24 24 0 0 1 48 0M50 8v22M40 18l10-10 10 10M16 80h68M30 90h40"/></g></symbol>
</defs></svg>`;
const use = (id, cls='') => `<svg class="${cls}" viewBox="${id==='i-lips'?'0 0 100 64':'0 0 100 100'}"><use href="#${id}"/></svg>`;

// ---------- WAX SEAL ----------
const waxSeal = (label='FTHR', opts={}) => {
  const f=opts.fill||C.lip, d=opts.deep||C.merlot, t=opts.text||C.cream;
  return svg('0 0 120 120',`<defs><radialGradient id="wg${label.length}" cx="38%" cy="32%"><stop offset="0" stop-color="${f}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs>
  <path d="${scallopSmooth(60,60,46,11,3.4)}" fill="url(#wg${label.length})"/><circle cx="60" cy="60" r="35" fill="none" stroke="${t}" stroke-opacity=".5" stroke-width="1.1"/>
  <circle cx="60" cy="60" r="31" fill="none" stroke="${t}" stroke-opacity=".28" stroke-width=".7" stroke-dasharray="1.5 2.5"/>
  <g transform="translate(43 38) scale(.34)"><path d="${HEART}" fill="${t}" fill-opacity=".92"/></g>
  <text x="60" y="80" text-anchor="middle" font-family="Bodoni Moda,serif" font-size="12" letter-spacing="3" fill="${t}" fill-opacity=".92" font-weight="600">${label}</text>
  <path d="M30 28c8-10 18-14 28-14" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none" stroke-linecap="round"/>`);
};

// ---------- DIVIDER ILLUSTRATIONS (viewBox 400×400, drawn in currentColor) ----------
const card = (x,y,rot,suit,idx)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-52" y="-76" width="104" height="152" rx="10" fill="var(--dv-bg,#671D35)" ${sw(1.6)}/>
 <rect x="-45" y="-69" width="90" height="138" rx="6" ${sw(.7)}/><text x="-38" y="-48" font-family="Bodoni Moda,serif" font-size="17" fill="currentColor">${idx}</text>
 <g transform="translate(-24 -22) scale(.48)"><use href="#i-${suit}" fill="currentColor"/></g>
 <text x="38" y="58" text-anchor="end" font-family="Bodoni Moda,serif" font-size="17" fill="currentColor" transform="rotate(180 38 52)">${idx}</text></g>`;
const dice = (x,y,r,dots)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-26" y="-26" width="52" height="52" rx="9" fill="var(--dv-bg,#671D35)" ${sw(1.6)}/>${dots.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="4.2" fill="currentColor"/>`).join('')}</g>`;
const art = {
prologue: svg('0 0 400 400', `${card(150,196,-24,'spade','K')}${card(250,196,22,'club','J')}${card(200,186,-1,'heart','A')}
  ${dice(112,336,-12,[[-12,-12],[12,12],[0,0],[-12,12],[12,-12]])}${dice(290,340,14,[[-10,-10],[10,10]])}
  <g transform="translate(180 300)"><path d="M20 8c-9 0-14 7-14 15 0 12 12 20 14 34 2-14 14-22 14-34 0-8-5-15-14-15z" fill="currentColor" opacity=".9"/><circle cx="20" cy="2" r="7" fill="currentColor"/></g>
  ${star4(60,70,12)}${star4(342,92,9)}${star4(330,260,7)}`),
mirror: svg('0 0 400 400', `<ellipse cx="200" cy="190" rx="112" ry="156" ${sw(2)}/><ellipse cx="200" cy="190" rx="100" ry="144" ${sw(.8)}/><ellipse cx="200" cy="190" rx="92" ry="136" ${sw(1.6)}/>
  <path d="M200 34c-14-14-34-14-34 4s20 16 24 4M200 34c14-14 34-14 34 4s-20 16-24 4" ${sw(1.8)}/><circle cx="200" cy="26" r="6" fill="currentColor"/>
  <path d="M110 120c10-30 40-60 70-70M118 160c8-26 28-48 50-60M262 250c-10 30-38 56-64 66M270 214c-6 20-20 40-38 52" ${sw(1.2)} opacity=".6"/>
  ${heartAt(150,150,1.0,'fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 5"')}
  <path d="M150 346l-34 44M250 346l34 44M126 380h148" ${sw(2)}/><path d="M92 190h-10M308 190h10" ${sw(1.6)}/>
  ${star4(330,70,12)}${star4(70,300,8)}${star4(318,300,6)}`),
contract: svg('0 0 400 400', `<g transform="rotate(-4 200 200)"><rect x="92" y="38" width="216" height="296" rx="3" fill="var(--dv-bg,#30232A)" ${sw(2)}/><rect x="102" y="48" width="196" height="276" ${sw(.7)}/>
  <path d="M132 82h136M146 98h108" ${sw(2.4)}/>
  ${[0,1,2,3].map(i=>`<rect x="118" y="${126+i*34}" width="13" height="13" ${sw(1.4)}/><path d="M146 ${133+i*34}h${[130,110,120,90][i]}" ${sw(1.1)}/>`).join('')}
  <path d="M121 131l4 5 8-11" ${sw(2)}/><path d="M121 233l4 5 8-11" ${sw(2)}/>
  <path d="M128 296c14-18 20 10 34-4s14-6 28-8 22 0 40-6" ${sw(1.6)}/><path d="M118 306h130" ${sw(.8)}/></g>
  <g transform="translate(236 258) rotate(8)">${waxSeal('FTHR',{}).replace('<svg','<svg width="112" height="112" x="0" y="0"').replace(/xmlns="[^"]+"/,'')}</g>
  <path d="M290 260c-6 40-10 70-22 106l14-10 8 20 10-34" ${sw(1.8)}/>${star4(70,90,10)}${star4(346,120,8)}`),
archive: svg('0 0 400 400', `<path d="M60 130h110l20-30h150a10 10 0 0 1 10 10v236a10 10 0 0 1-10 10H70a10 10 0 0 1-10-10z" ${sw(2.2)} fill="var(--dv-bg,#B92B42)"/>
  <path d="M60 130h280v-14" ${sw(1.2)}/><rect x="84" y="156" width="232" height="182" ${sw(.8)}/>
  <g transform="translate(108 206) rotate(-6)"><rect x="0" y="0" width="92" height="104" fill="var(--dv-bg,#B92B42)" ${sw(1.6)}/><rect x="8" y="8" width="76" height="66" ${sw(1)}/><path d="M16 94h40" ${sw(1.2)}/>${heartAt(34,26,.34,'fill="currentColor"')}</g>
  <g transform="translate(212 176) rotate(7)"><rect x="0" y="0" width="92" height="104" fill="var(--dv-bg,#B92B42)" ${sw(1.6)}/><rect x="8" y="8" width="76" height="66" ${sw(1)}/><path d="M16 94h50" ${sw(1.2)}/><circle cx="46" cy="40" r="13" ${sw(1.4)}/></g>
  <g transform="translate(116 300) rotate(-9)"><rect width="168" height="34" fill="none" ${sw(2.4)}/><rect x="4" y="4" width="160" height="26" ${sw(.8)}/><text x="84" y="25" text-anchor="middle" font-family="Libre Baskerville,serif" font-weight="700" font-size="15" letter-spacing="4" fill="currentColor">CONFIDENTIAL</text></g>
  <path d="M312 70v50a12 12 0 0 1-24 0V80" ${sw(2)} transform="translate(0 -20) rotate(8 300 90)"/>${star4(70,60,9)}`),
dream: svg('0 0 400 400', `<path d="M200 200C150 130 70 120 52 170s60 70 148 30z" ${sw(2)}/><path d="M200 200C250 130 330 120 348 170s-60 70-148 30z" ${sw(2)}/>
  <path d="M200 200C160 150 100 150 88 176" ${sw(.9)}/><path d="M200 200C240 150 300 150 312 176" ${sw(.9)}/>
  <path d="M200 200c-30 50-60 100-90 150l34-12 12 34 36-92zM200 200c30 50 60 100 90 150l-34-12-12 34-36-92z" ${sw(2)}/>
  <rect x="176" y="176" width="48" height="48" rx="14" fill="var(--dv-bg,#EAB0C0)" ${sw(2.2)}/>${heartAt(184,184,.32,'fill="currentColor"')}
  <g transform="translate(86 262) rotate(-9)"><rect width="74" height="86" fill="var(--dv-bg,#EAB0C0)" ${sw(1.6)}/><rect x="7" y="7" width="60" height="50" ${sw(.9)}/><path d="M14 72h32" ${sw(1)}/></g>
  <g transform="translate(250 78) rotate(8)"><rect width="74" height="86" fill="var(--dv-bg,#EAB0C0)" ${sw(1.6)}/><rect x="7" y="7" width="60" height="50" ${sw(.9)}/><path d="M14 72h26" ${sw(1)}/></g>
  ${star4(70,80,10)}${star4(340,300,9)}${star4(330,200,6)}`),
stars: svg('0 0 400 400', `<circle cx="200" cy="190" r="150" ${sw(1.8)}/><circle cx="200" cy="190" r="134" ${sw(.8)}/><circle cx="200" cy="190" r="86" ${sw(1)}/><circle cx="200" cy="190" r="22" ${sw(1)}/>
  ${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${200+Math.cos(a)*134} ${190+Math.sin(a)*134}L${200+Math.cos(a)*150} ${190+Math.sin(a)*150}M${200+Math.cos(a)*22} ${190+Math.sin(a)*22}L${200+Math.cos(a)*134} ${190+Math.sin(a)*134}" ${sw(.5)} opacity=".6"/>`}).join('')}
  ${Array.from({length:60},(_,i)=>{const a=i*Math.PI/30;return `<path d="M${200+Math.cos(a)*134} ${190+Math.sin(a)*134}L${200+Math.cos(a)*140} ${190+Math.sin(a)*140}" ${sw(.7)}/>`}).join('')}
  <g transform="translate(150 140) scale(.9)"><path d="M62 8A42 42 0 1 0 92 66 34 34 0 1 1 62 8z" fill="currentColor"/></g>
  <path d="M104 96L148 70L196 96L212 140L270 126L300 176L254 214L270 270" ${sw(1.2)} stroke-dasharray="2 4"/>
  ${[[104,96],[148,70],[196,96],[212,140],[270,126],[300,176],[254,214],[270,270]].map(([x,y])=>star4(x,y,7)).join('')}
  ${[0,1,2,3,4,5,6,7].map(i=>{const x=62+i*39;const k=i;return `<g transform="translate(${x} 368)"><circle r="12" ${sw(1.3)}/><path d="M0 -12A12 12 0 0 ${k<4?1:0} 0 12 ${k===0||k===7?'':`A${Math.abs(12-k*3.4)} 12 0 0 ${k<4?0:1} 0 -12`}Z" fill="currentColor" opacity="${k===0||k===7?0:.85}"/></g>`}).join('')}`),
field: svg('0 0 400 400', `<g ${sw(1.6)}><rect x="48" y="60" width="304" height="304" rx="6" fill="var(--dv-bg,#671D35)"/><rect x="60" y="72" width="280" height="280" ${sw(.7)}/>
  <path d="M200 72v280M60 212h280" ${sw(.6)}/>
  ${[0,1,2,3].map(i=>[0,1,2,3].map(j=>(i+j)%2?`<rect x="${60+i*70}" y="${72+j*70}" width="70" height="70" fill="currentColor" opacity=".14" stroke="none"/>`:'').join('')).join('')}</g>
  <path d="M72 330C130 330 140 270 170 270s40 40 86 30 70-70 38-110-90-18-100-60 40-62 60-52" ${sw(2)} stroke-dasharray="1 7"/>
  <g transform="translate(110 100)"><use href="#i-heart" width="60" height="60" fill="currentColor"/></g>
  <g transform="translate(250 104)"><use href="#i-spade" width="52" height="52" fill="currentColor"/></g>
  <g transform="translate(106 258)"><use href="#i-diamond" width="46" height="46" fill="currentColor"/></g>
  <g transform="translate(262 262)"><use href="#i-club" width="52" height="52" fill="currentColor"/></g>
  <g transform="translate(186 176)"><path d="M14 6C5 6 1 12 1 19c0 10 10 17 13 30 3-13 13-20 13-30C27 12 23 6 14 6z" fill="currentColor"/><circle cx="14" cy="1" r="7" fill="currentColor"/></g>`),
book: svg('0 0 400 400', `<g ${sw(2)}><rect x="96" y="40" width="208" height="320" rx="8" fill="var(--dv-bg,#30232A)"/><rect x="108" y="52" width="184" height="296" rx="4" ${sw(.8)}/><path d="M96 40v320M120 40v320" ${sw(1.2)}/>
  <path d="M304 70h14a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-14M304 114h14a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-14M304 158h14a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-14M304 202h14a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-14" ${sw(1.2)}/>
  <path d="M262 40v320" stroke-width="5" stroke="#B92B42"/><path d="M262 340v50l10-10 10 10v-50" fill="#B92B42" stroke="#B92B42"/>
  <path d="M96 62h22M96 338h22M304 62h-22M304 338h-22" ${sw(3.5)}/></g>
  <path d="M170 150h96M170 170h60" ${sw(1.3)} opacity=".7"/>
  ${heartAt(182,196,.44,'fill="currentColor"')}<text x="212" y="296" text-anchor="middle" font-family="Bodoni Moda,serif" font-style="italic" font-size="22" fill="currentColor">the</text><text x="212" y="320" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="9" letter-spacing="3" fill="currentColor">LITTLE BLACK BOOK</text>
  ${star4(60,90,11)}${star4(344,300,8)}`),
court: svg('0 0 400 400', `<g ${sw(2)}><path d="M200 70v270M150 340h100M164 340c4-14 8-20 36-20s32 6 36 20" /><circle cx="200" cy="58" r="10"/>
  <path d="M72 108h256" /><path d="M72 108c0 0 0 0 0 0M72 108L40 196h64zM328 108l-32 88h64z" />
  <path d="M40 196a32 14 0 0 0 64 0M296 196a32 14 0 0 0 64 0"/><path d="M72 108V92M328 108V92"/><circle cx="72" cy="86" r="5"/><circle cx="328" cy="86" r="5"/></g>
  <g ${sw(1)}><path d="M56 120L72 108L88 120M312 120L328 108L344 120" opacity=".7"/></g>
  <g transform="translate(168 276)"><rect width="64" height="10" rx="3" ${sw(1.6)}/></g>
  <path d="M120 372c40 14 120 14 160 0" ${sw(1.4)}/>${heartAt(184,148,.32,'fill="currentColor"')}${star4(76,300,9)}${star4(332,300,9)}${star4(200,24,7)}`),
over: svg('0 0 400 400', `<path d="M70 70h112l12 20-14 24 16 22-12 26 14 22-14 26H70z" fill="var(--dv-bg,#EAB0C0)" ${sw(2)}/><path d="M330 90H224l-10 24 16 22-14 26 16 20-12 24 14 28h96z" fill="var(--dv-bg,#EAB0C0)" ${sw(2)} transform="translate(0 6) rotate(5 280 200)"/>
  <path d="M92 108h72M92 128h58M92 148h66M92 168h40" ${sw(1.2)}/><path d="M252 140h60M262 160h50M248 180h56" ${sw(1.2)} transform="rotate(5 280 200)"/>
  <g transform="translate(130 250) rotate(-24) scale(1.9)"><use href="#i-rose" width="100" height="100" color="currentColor"/></g>
  <path d="M96 340c40-30 80-20 110-60" ${sw(1.6)}/><path d="M150 320c-6-18-1-26 12-34-2 14 0 22-12 34zM180 304c6-16 16-18 28-16-4 12-14 18-28 16z" ${sw(1.2)}/>
  ${star4(330,330,8)}${star4(60,250,7)}<path d="M240 330c20-4 34 4 48 2" ${sw(1)} stroke-dasharray="2 5"/>`),
end: svg('0 0 400 400', `<g ${sw(3)}><circle cx="162" cy="214" r="74"/><circle cx="238" cy="214" r="74"/></g><g ${sw(1)}><circle cx="162" cy="214" r="66"/><circle cx="238" cy="214" r="66"/></g>
  <path d="M200 140l12 18-12 18-12-18z" fill="currentColor"/>
  <path d="M140 66C170 30 230 30 260 66" ${sw(1.4)}/><path d="M92 340c36 20 80 24 108 6 28 18 72 14 108-6" ${sw(1.6)}/>
  <path d="M250 86l30-10M270 112l30-6" ${sw(1.2)}/>
  ${heartAt(180,36,.4,'fill="currentColor"')}<path d="M200 346l-24 44 24-14 24 14z" ${sw(1.6)}/>${star4(66,120,9)}${star4(340,150,10)}${star4(70,330,6)}`),
epilogue: svg('0 0 400 400', `<g ${sw(2)}><rect x="52" y="108" width="296" height="204" rx="5" fill="var(--dv-bg,#F8EFDF)"/><path d="M52 112l148 112 148-112M52 308l108-100M348 308l-108-100" /></g>
  <g transform="translate(150 150)">${waxSeal('FTHR',{}).replace('<svg','<svg width="100" height="100"').replace(/xmlns="[^"]+"/,'')}</g>
  <path d="M296 58c-12-24 2-44 20-48-4 20 4 36-20 48zM310 78c14-12 34-8 44 6-18 8-34 8-44-6zM296 58c-6 14-4 36 6 56" ${sw(1.4)}/>
  <path d="M96 62c0 0 14 22 38 22" ${sw(1)} opacity=".6"/>${star4(66,70,10)}${star4(344,350,8)}${star4(200,360,6)}`)
};

// ---------- extra inline pieces ----------
const wheel = () => svg('0 0 400 400', `<g ${sw(1.2)} color="#B69860"><circle cx="200" cy="200" r="188"/><circle cx="200" cy="200" r="160"/><circle cx="200" cy="200" r="104"/><circle cx="200" cy="200" r="38"/>
  ${Array.from({length:12},(_,i)=>{const a=(i*30)*Math.PI/180;return `<path d="M${200+Math.cos(a)*38} ${200+Math.sin(a)*38}L${200+Math.cos(a)*160} ${200+Math.sin(a)*160}"/><path d="M${200+Math.cos(a)*160} ${200+Math.sin(a)*160}L${200+Math.cos(a)*188} ${200+Math.sin(a)*188}"/>`}).join('')}</g>
  ${Array.from({length:12},(_,i)=>{const a=(i*30+15)*Math.PI/180;return `<text x="${200+Math.cos(a)*132}" y="${204+Math.sin(a)*132}" text-anchor="middle" font-family="Bodoni Moda,serif" font-style="italic" font-size="15" fill="#671D35">${((i+6)%12)+1}</text>`}).join('')}
  ${Array.from({length:12},(_,i)=>{const a=(i*30+15)*Math.PI/180;return `<circle cx="${200+Math.cos(a)*174}" cy="${200+Math.sin(a)*174}" r="9" fill="none" stroke="#B69860" stroke-width=".8" stroke-dasharray="1.5 2"/>`}).join('')}
  <path d="M200 200m-38 0" /><text x="200" y="196" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="6" letter-spacing="2" fill="#671D35" font-weight="700">NAME</text><text x="200" y="206" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="5" letter-spacing="1.5" fill="#B69860">DATE · TIME · PLACE</text>
  <text x="14" y="204" font-family="Libre Baskerville,serif" font-size="7" fill="#671D35" font-weight="700" letter-spacing="2">ASC</text><text x="354" y="204" font-family="Libre Baskerville,serif" font-size="7" fill="#671D35" font-weight="700" letter-spacing="2">DSC</text>`);
const mirrorFrame = () => svg('0 0 300 520', `<g fill="#FDF9F1" stroke="#B69860" stroke-width="2.2"><ellipse cx="150" cy="250" rx="132" ry="226"/></g><ellipse cx="150" cy="250" rx="122" ry="216" fill="none" stroke="#B69860" stroke-width=".8"/><ellipse cx="150" cy="250" rx="112" ry="206" fill="#FDF9F1" stroke="#671D35" stroke-width="1.3"/>
  <path d="M150 24c-16-16-40-14-40 6s24 16 28 4M150 24c16-16 40-14 40 6s-24 16-28 4" fill="none" stroke="#B69860" stroke-width="2"/><circle cx="150" cy="14" r="6" fill="#B92B42"/>
  <path d="M70 120c10-30 34-52 60-62M64 170c6-22 20-40 36-52" fill="none" stroke="#EAB0C0" stroke-width="2" opacity=".8"/>`);
const envelope = () => svg('0 0 300 200', `<rect x="4" y="4" width="292" height="192" rx="4" fill="#FDF9F1" stroke="#B69860" stroke-width="1.4"/><path d="M4 8l146 102L296 8M4 196l102-98M296 196L194 98" fill="none" stroke="#B69860" stroke-width="1.1"/>
  <g transform="translate(112 52)">${waxSeal('FTHR').replace('<svg','<svg width="76" height="76"').replace(/xmlns="[^"]+"/,'')}</g>`);
const ladyJustice = () => svg('0 0 200 340', `<g fill="none" stroke="#671D35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="100" cy="64" r="20" fill="#FDF9F1"/><path d="M80 60h40" stroke="#B92B42" stroke-width="7"/><path d="M82 48c4-14 32-14 36 0M118 60c8 4 12 12 10 24M82 60c-8 4-10 14-8 26" /><path d="M96 42c0-12 8-16 10-16s8 6 8 14" />
  <path d="M86 82c-2 10-4 20-6 30L60 330h80L120 112c-2-10-4-20-6-30"/><path d="M80 112c-14 10-20 20-24 30M120 112c14 14 20 30 28 56"/>
  <path d="M100 100v230M84 150c10 14 20 14 32 0M80 210c14 14 26 14 40 0"/>
  <path d="M148 168l0 0" /><path d="M56 142L38 86" /><path d="M14 58h56M42 58v28" /><path d="M14 58l-10 30h20zM70 58l-10 30h20z" stroke="#B69860"/><path d="M4 88a10 5 0 0 0 20 0M60 88a10 5 0 0 0 20 0" stroke="#B69860"/><circle cx="42" cy="52" r="3" fill="#B69860"/>
  <path d="M148 168V300M134 186h28" stroke="#B69860" stroke-width="3"/><path d="M148 300l-5 16h10z" fill="#B69860" stroke="none"/></g>`);
const roseLine = (c='#671D35') => svg('0 0 100 100', `<g fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M50 40m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0a16 16 0 1 1-32 0a20 20 0 1 1 40 0"/><path d="M50 62C48 74 44 84 36 94M44 80c-10-4-16 2-18 8 8 2 14 0 18-8zM48 74c8-6 16-4 20 2-8 4-14 4-20-2z"/></g>`);
const bigThree = { sun:'i-sun', moon:'i-moon', rising:'i-rising' };

const motifs = ['prologue','mirror','contract','archive','dream','stars','field','book','court','over','end','epilogue'];
module.exports = { C, sprite, use, art, waxSeal, wheel, mirrorFrame, envelope, ladyJustice, roseLine, star4, heartAt, HEART, svg, motifs, scallopSmooth };
