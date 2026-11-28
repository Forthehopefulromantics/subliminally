#!/usr/bin/env node
// contact sheet: node src/sheet.js out.png 5,6,7,8 [--cols 4] [--zoom .6] [--file build/book.html]
const { chromium } = require('playwright'); const path=require('path');
const a=process.argv.slice(2); const out=a[0], pages=a[1].split(','); const get=(k,d)=>{const i=a.indexOf(k);return i<0?d:a[i+1]};
const cols=+get('--cols',4), zoom=+get('--zoom',.6), file=get('--file','build/book.html');
(async()=>{ const b=await chromium.launch(); const w=Math.round(672*zoom)*cols+ (cols+1)*8;
 const p=await b.newPage({viewport:{width:w,height:900},deviceScaleFactor:1.25}); await p.goto('file://'+path.resolve(file)); await p.evaluate(()=>document.fonts.ready);
 await p.evaluate(([pages,zoom])=>{ const wrap=document.createElement('div'); wrap.style.cssText='display:flex;flex-wrap:wrap;gap:8px;padding:8px;background:#999;position:absolute;top:0;left:0;z-index:99999'; 
   pages.forEach(n=>{ const el=document.getElementById('p'+n); if(!el) return; const c=el.cloneNode(true); c.style.zoom=zoom; c.style.boxShadow='none'; wrap.appendChild(c); }); const sp=document.body.querySelector('svg[width="0"]'); document.body.innerHTML=''; document.body.appendChild(sp); document.body.style.padding='0'; document.body.appendChild(wrap); },[pages,zoom]);
 await p.waitForTimeout(300); await p.screenshot({path:out,fullPage:true}); await b.close(); })();
