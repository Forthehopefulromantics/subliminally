#!/usr/bin/env node
// QA: detects content overflowing its safe area on any of the 208 pages; optionally screenshots pages.
// usage: node src/qa.js [--shots 7,8,9] [--out dir] [--scale 1]
const { chromium } = require('playwright'); const path=require('path'), fs=require('fs');
const args = process.argv.slice(2); const get=(k,d)=>{const i=args.indexOf(k);return i<0?d:args[i+1]};
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({ viewport:{width:760,height:1100}, deviceScaleFactor:+get('--scale',1) });
  await p.goto('file://'+path.join(__dirname,'../build/book.html')); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(400);
  const issues = await p.evaluate(()=>{ const res=[]; document.querySelectorAll('.page').forEach(pg=>{
    const n=+pg.dataset.page; if (pg.classList.contains('dark')) return; const box=pg.querySelector('.pg'); if(!box) return; const r=box.getBoundingClientRect(); const pr=pg.getBoundingClientRect();
    let worst=0, who='';
    box.querySelectorAll('*').forEach(el=>{ if (el.closest('.collage')&&el.parentElement.classList.contains('collage')) return; const e=el.getBoundingClientRect(); if(!e.width||!e.height) return; if (getComputedStyle(el).position==='absolute' && el.closest('.mirror-frame')) return;
      let over=e.bottom-r.bottom; if (/rotate/.test(getComputedStyle(el).transform==='none'?'':'rotate')) over-=10; if (over>worst){worst=over;who=el.className||el.tagName;} });
    const sh = box.scrollHeight - box.clientHeight;
    // text clipped inside fixed boxes
    let clipped=0; box.querySelectorAll('.lines,.wr,.box,.exh').forEach(el=>{ if (el.scrollHeight-el.clientHeight>3 && getComputedStyle(el).overflow!=='visible') clipped++; });
    // content outside safe area horizontally
    let hover=0; const cs=getComputedStyle(pg); box.querySelectorAll('*').forEach(el=>{ const e=el.getBoundingClientRect(); if(e.width&&(e.right>r.right+3||e.left<r.left-3) && !el.closest('.collage') && !el.closest('.ribbon-h')) hover=Math.max(hover,Math.max(e.right-r.right,r.left-e.left)); });
    if (worst>2||hover>6) res.push({n,overBottom:Math.round(worst),scroll:sh,hover:Math.round(hover),who:String(who).slice(0,40)}); });
    return res; });
  console.log(issues.length?issues.map(i=>`p${i.n}: bottom+${i.overBottom}px scroll+${i.scroll} h+${i.hover} (${i.who})`).join('\n'):'NO OVERFLOW on any page');
  const shots = get('--shots',''); if (shots) { const out=get('--out',path.join(__dirname,'../previews')); fs.mkdirSync(out,{recursive:true});
    for (const n of shots.split(',')) { const el = await p.$(`#p${n}`); if (el) await el.screenshot({path:path.join(out,`p${String(n).padStart(3,'0')}.png`)}); } }
  await b.close();
})();
