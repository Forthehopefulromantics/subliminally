#!/usr/bin/env node
// PDFs (print proof + digital/Goodnotes with section tabs & links) and per-template layout specs (inches) for Canva rebuilds.
const { chromium } = require('playwright'); const path=require('path'), fs=require('fs');
const R=p=>path.join(__dirname,'..',p);
(async()=>{ const b=await chromium.launch(); fs.mkdirSync(R('export/layout-specs'),{recursive:true});
 for (const [f,o] of [['build/book-print.html','export/the-dating-game-print-proof.pdf'],['build/book-digital.html','export/the-dating-game-goodnotes.pdf']]) {
  const p=await b.newPage(); await p.goto('file://'+R(f)); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500);
  await p.pdf({path:R(o),width:'7in',height:'10in',printBackground:true,preferCSSPageSize:true,outline:true,tagged:true}); await p.close(); console.log('wrote',o); }
 const p=await b.newPage(); await p.goto('file://'+R('build/book.html')); await p.evaluate(()=>document.fonts.ready);
 const gal=JSON.parse(fs.readFileSync(R('build/.gallery.json')));
 const index=[];
 for (const g of gal) { const spec=await p.evaluate(n=>{ const pg=document.getElementById('p'+n); const pr=pg.getBoundingClientRect(); const I=v=>+(v/96).toFixed(3); const els=[];
   pg.querySelectorAll('*').forEach(el=>{ if(['path','use','circle','g','ellipse','rect','line','text','defs','symbol','tspan'].includes(el.tagName.toLowerCase())&&el.tagName!=='svg') return; const r=el.getBoundingClientRect(); if(r.width<2||r.height<2) return; const cs=getComputedStyle(el);
     const own=[...el.childNodes].filter(c=>c.nodeType===3).map(c=>c.textContent.trim()).join(' ').trim(); const hasBox=(cs.backgroundColor!=='rgba(0, 0, 0, 0)'||parseFloat(cs.borderTopWidth)>0||cs.backgroundImage!=='none'); if(!own&&!hasBox&&el.tagName!=='svg') return;
     els.push({role:(el.getAttribute('class')||el.tagName.toLowerCase()).split(' ')[0],x:I(r.left-pr.left),y:I(r.top-pr.top),w:I(r.width),h:I(r.height),...(own?{text:own,font:cs.fontFamily.split(',')[0].replace(/['"]/g,''),pt:+(parseFloat(cs.fontSize)*.75).toFixed(1),weight:cs.fontWeight,italic:cs.fontStyle==='italic',color:cs.color,caps:cs.textTransform==='uppercase',tracking:cs.letterSpacing}:{}),...(cs.backgroundColor!=='rgba(0, 0, 0, 0)'?{fill:cs.backgroundColor}:{}),...(parseFloat(cs.borderTopWidth)>0?{stroke:cs.borderTopColor,strokePt:+(parseFloat(cs.borderTopWidth)*.75).toFixed(2)}:{}),...(el.tagName==='svg'?{vector:true}:{}) }); });
   return {page:n,template:pg.dataset.tpl,sizeIn:[7,10],side:pg.classList.contains('recto')?'recto':'verso',elements:els}; }, g.n);
  fs.writeFileSync(R(`export/layout-specs/${g.t.replace(/[^a-z0-9-]/gi,'_')}.json`),JSON.stringify(spec)); index.push({template:g.t,page:g.n,elements:spec.elements.length}); }
 fs.writeFileSync(R('export/layout-specs/_index.json'),JSON.stringify(index,null,1)); console.log('specs',index.length);
 await b.close(); })();
