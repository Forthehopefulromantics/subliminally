// THE DATING GAME — single source of truth for the 208-page plan.
const lib = require('./lib');
const { SECTIONS, secOf } = lib;
const mods = ['s0-prologue-I','s1-II-III','s2-IV-V-VI','s3-VII','s4-VIII-IX','s5-X-E'].map(m=>require('./content/'+m));
const EX = Object.assign({}, ...mods.map(m=>m.EX));
const D  = Object.assign({}, ...mods.map(m=>m.D));
EX.Q = undefined; delete EX.Q;

const TT = { 'prologue-open':'Welcome &amp; How to Play','player-profile':'Player Profile &amp; Current Romantic Status','rules-of-game':'Rules of the Game &amp; What Brought Me Here?','contract-self':'Contract With Myself',
 'blueprint':'Dream Partner Blueprint','vision-board':'Relationship Vision Board','letter-future':'Letter to My Future Lover','bingo':'Dating Bingo','invoice':'The Emotional Invoice','graveyard':'Graveyard of Excuses','archive-wall':'The Archive Wall',
 'case-file-1':'Former Project Report','case-file-2':'Former Project Report (Case 2)','courtroom-1':'The Emotional Courtroom','courtroom-2':'The Emotional Courtroom (Case 2)','unsent-text':'The Unsent Text','never-said':'Things I Never Got to Say','obituary':'Romantic Obituary','permission':'Permission to Begin Again',
 'rel-agreement':'Relationship Agreement','hundred-q':'100 Questions Before Commitment','checkin':'Relationship Check-In &amp; Continuing to Date Each Other','letter-past':'Letter to Who I Was','letter-becoming':'Letter to Who I Am Becoming','letter-future-2':'Letter to My Future Lover (II)','promises':'My Promises Moving Forward','unwritten':'Unwritten Love Stories',
 'butterflies':'The Butterflies Report','progress-report':'Romantic Progress Report','monthly-recap':'Monthly Dating Recap','roster':'Dating Roster','profile':'Romantic Profile','debrief':'Date Debrief','court-rules':'Rules of the Court' };
const strip = s => String(s).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&rsquo;/g,'’').replace(/&lsquo;/g,'‘').replace(/&ldquo;/g,'“').replace(/&rdquo;/g,'”').replace(/&nbsp;/g,' ');

// ---- the page plan ----
const plan = {};
const put = (n, spec) => { if (plan[n]) throw new Error('page '+n+' double-booked'); plan[n]=spec; };
const ex = (n,id,part) => put(n,{k:'ex',id,part});
['prologue-open','player-profile','rules-of-game','contract-self'].forEach((id,i)=>ex(1+i,id));
const section = (k, list) => { const s=SECTIONS.find(x=>x.k===k); list.forEach((e,i)=>{ const n=s.start+i; if (Array.isArray(e)) ex(n,e[0],e[1]); else if (e==='divider') put(n,{k:'divider'}); else if (['opener','inter','closing','free','monthly'].includes(e)) put(n,{k:e}); else ex(n,e); }); if (list.length!==s.len) throw new Error(`section ${k} has ${list.length}/${s.len} pages`); };
section('I',['divider','opener','red-flags-own',['mirror-test',0],['mirror-test',1],'type-type','shadow',['attachment',0],['attachment',1],'triggers','audacity','double-standards','unlearning',['apology',0],['apology',1],['green-own',0],['green-own',1],['becoming',0],['becoming',1],'inter','mirror-check','monthly','closing','free']);
section('II',['divider','opener','non-negotiables','negotiables-pref','dealbreakers-ick','red-reg','yellow-reg','green-reg','gold-reg','boundaries-control','standards-entitlement','ick-or-avoidance','reciprocity','inter','closing','free']);
section('III',['divider','opener','case-index',['case-file-1',0],['case-file-1',1],['case-file-2',0],['case-file-2',1],'invoice','potential-reality','graveyard','pattern-detector','plot-twist','exit-interview','lessons-twice','archive-wall','inter','closing','free']);
section('IV',['divider','opener','blueprint',['vision-board',0],['vision-board',1],'day-in-life','feel-love','shared-values','home-create','fantasy-compat','letter-future','contribution']);
section('V',['divider','opener','cosmic-blueprint','big-three','mercury','venus','mars','elements','cosmic-chart',['beyond-chart',0],['beyond-chart',1],'closing']);
section('VI',['divider','opener','dating-intentions','readiness','bingo','audition-reversal','starters','chem-compat','safety-plan','without-losing']);
{ const s=SECTIONS.find(x=>x.k==='VII'); put(97,{k:'divider'}); put(98,{k:'opener'}); ex(99,'roster');
  for (let n=100;n<=155;n++){ const o=n-100, pk=Math.floor(o/7)+1, r=o%7; if (r===0) put(n,{k:'profile',pk}); else put(n,{k:'debrief',pk,d:r}); }
  ['words-actions','delusion-detox','butterflies','progress-report','monthly-recap'].forEach((id,i)=>ex(156+i,id)); }
section('VIII',['divider','opener','court-rules',['courtroom-1',0],['courtroom-1',1],'projection','intuition-anxiety','unsent-text','conflict-autopsy','other-perspective','repair-report','avoiding','inter',['courtroom-2',0],['courtroom-2',1],'closing']);
section('IX',['divider','opener','rejection-report','crush-autopsy','exit-interview-2','never-said','closure-no-convo','miss-vs-had','obituary','returning','permission','closing']);
section('X',['divider','opener','commit-ready','exclusivity',['hundred-q',0],['hundred-q',1],['hundred-q',2],['hundred-q',3],'rel-agreement','conflict-plan','goals','checkin']);
section('E',['divider','opener','letter-past','letter-becoming','letter-future-2','taught-me','promises','unwritten']);
for (let n=1;n<=208;n++) if (!plan[n]) throw new Error('page '+n+' unplanned');

// ---- section TOC (exercise → first page) ----
const exTitle = id => strip((EX[id] && (EX[id].title || (EX[id].pages && EX[id].pages[0].title))) || TT[id] || id);
const toc = {};
SECTIONS.forEach(s=>{ toc[s.k]=[]; const seen=new Set();
  for (let n=s.start;n<s.start+s.len;n++){ const p=plan[n];
    if (p.k==='ex' && !seen.has(p.id)){ seen.add(p.id); toc[s.k].push({id:p.id,no:EX[p.id].no,title:TT[p.id]?strip(TT[p.id]):exTitle(p.id),page:n}); }
    if (p.k==='profile' && !seen.has('profile')){ seen.add('profile'); toc[s.k].push({id:'profile',no:'•',title:'Romantic Profiles (8) &amp; Date Debriefs (48)'.replace('&amp;','&'),page:n}); } } });

function build(n) {
  const spec = plan[n], s = secOf(n);
  switch (spec.k) {
    case 'divider': return lib.divider(n, {...s, dq: strip((D[s.k]&&D[s.k].quote)||D[s.k]&&D[s.k].dq||'')}, toc[s.k].filter(e=>e.id!=='court-rules'&&e.id!=='case-index'&&e.id!=='prologue-open'));
    case 'opener':  return lib.opener(n, s, D[s.k], toc[s.k].map(e=>({...e,no:e.no===0?'✦':e.no})));
    case 'inter':   return lib.intermission(n, s, D[s.k].inter);
    case 'closing': return lib.closing(n, s, D[s.k].closing);
    case 'free':    return lib.freewrite(n, s, D[s.k].free);
    case 'monthly': return lib.monthly(n, s, D[s.k].monthly);
    case 'profile': return EX.profile.render(n,{k:spec.pk});
    case 'debrief': return EX.debrief.render(n,{k:spec.pk,d:spec.d});
    case 'ex': {
      const e = EX[spec.id]; if (!e) throw new Error('missing exercise '+spec.id);
      if (e.pages) { const part = e.pages[spec.part||0]; if (part.render) return part.render(n,{}); const m={id:e.id,no:e.no,...part}; if(!m.kick&&e.pages.length>1) m.kick=`Exercise ${e.no} · part ${spec.part+1} of ${e.pages.length}`; return lib.worksheet(n,m,{tpl:`${e.id}-${spec.part}`}); }
      if (e.render) return e.render(n,{});
      return lib.worksheet(n, e);
    }
    default: throw new Error('bad spec '+spec.k);
  }
}
module.exports = { plan, build, toc, EX, D, TT, strip, exTitle, SECTIONS, secOf, lib };
