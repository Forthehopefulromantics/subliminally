const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};
const flagIcon = (c) => `<svg viewBox="0 0 100 100" style="width:.36in;height:.36in;color:${c};fill:${c}"><use href="#i-flag"/></svg>`;

/* ============================ SECTION II — TERMS & CONDITIONS ============================ */
D.II = {
  essayTitle:'Read the fine print aloud',
  essay:['Every relationship comes with terms and conditions. The only question is whether they were read aloud at the beginning or discovered in a dispute at the end. Most of us click <i>I agree</i> on a stranger&rsquo;s charm: the late replies, the vague plans, the &ldquo;I don&rsquo;t really do labels,&rdquo; and then act shocked when the fine print is enforced.',
         'This section is you drafting your own terms: in plain language, in advance, in your own handwriting. A standard is a sentence that starts with <i>I need</i> and ends without a threat. A boundary describes what <b>you</b> will do, never what someone else must. Unconditional love is a gorgeous thing to feel. Unconditional access is a different product, and it was never for sale.'],
  quote:'Love can be unconditional. Access to you does not have to be.',
  edu:'A <b>boundary</b> is about your own behavior (<i>&ldquo;If plans are cancelled twice without notice, I stop making plans&rdquo;</i>). <b>Control</b> is about theirs (<i>&ldquo;You can&rsquo;t see your friends&rdquo;</i>). A <b>standard</b> is what you need for the relationship to work for you; <b>entitlement</b> is expecting it without offering the same. Quick test: would I accept this same term applied to me?',
  fine:'By turning this page, you agree to read your own terms.',
  closing:{ title:'The Terms, <i>Signed</i>', sub:'Your agreement with yourself, in order of importance.',
    blocks:[RAW(`<div class="box dbl" style="flex:none"><span class="lbl">My top three non-negotiables</span><ol style="margin:.05in 0 0 .22in;font:italic 500 12pt/1.9 var(--f-serif)"><li><span style="display:inline-block;width:92%;border-bottom:.6pt solid var(--gold)">&nbsp;</span></li><li><span style="display:inline-block;width:92%;border-bottom:.6pt solid var(--gold)">&nbsp;</span></li><li><span style="display:inline-block;width:92%;border-bottom:.6pt solid var(--gold)">&nbsp;</span></li></ol></div>`),
      L('What was hardest to put in writing, and why?',{tag:'Hard',g:1}),L('Where do my terms need softening, or my courage needs strengthening?',{tag:'Edit',g:1}),L('How will I communicate a term kindly when someone crosses it?',{tag:'Practice',n:4})] },
  inter:{ quote:'Chemistry gets you a first date. Terms get you a second chapter.', line:'You are allowed to want what you want. Say it plainly. Watch who leans in.', stickers:[{t:'Read the fine print',i:'i-check'},{t:'Terms clearly stated',i:'i-star'},{t:'Boundary held',i:'i-key'},{t:'Golden flag spotted',i:'i-flag'},{t:'Standards, not scorecards',i:'i-scale'},{t:'Said it plainly',i:'i-heart'}], fine:'Void where prohibited by self-respect.' },
  free:{ title:'Amendments &amp; <i>Addenda</i>', sub:'Terms change as you do. Log the revisions.', hand:'date every amendment ✎ — you are allowed to evolve', fine:'Last updated: whenever you learned something.', style:'' }
};

EX['non-negotiables'] = { id:'non-negotiables', no:1, title:'Non-<i>Negotiables</i>', sub:'Article I: the terms that hold up the building.',
  rules:'A non-negotiable is a <b>value, need or safety condition</b> that must be true for you to feel respected and free. Test each: <i>is this about safety, honesty, respect, or a core life direction, or is it a preference?</i>',
  blocks:[RAW(`<div class="col" style="gap:.1in;flex:1;min-height:0">${[1,2,3,4,5].map(i=>`<div class="clause" style="grid-template-columns:.3in 1fr"><div class="no">${i}</div><div class="col" style="gap:.03in"><div class="field"><span class="lbl">Non-negotiable</span><span class="ln"></span></div><div class="field"><span class="lbl">Why it matters to me</span><span class="ln"></span></div><div class="field"><span class="lbl">How I&rsquo;ll know it&rsquo;s being honored</span><span class="ln"></span></div><div class="fx" style="gap:.15in;font:700 5.6pt var(--f-text);letter-spacing:.1em;color:var(--ink-70);text-transform:uppercase;align-items:center">${['Safety','Honesty','Respect','Life direction'].map(x=>`<span style="display:flex;gap:.05in;align-items:center">${cb()}${x}</span>`).join('')}</div></div></div>`).join('')}</div>`),
    N('hand','if I can’t say why, it might be a preference. if I can, it belongs here.'),
    RAW(`<div class="frow" style="flex:none;align-items:flex-end;gap:.2in"><div><div class="sigline"></div><div class="sigcap">Initialed, in agreement with myself</div></div><div style="flex:none;width:.6in">${A.waxSeal('FTHR').replace('<svg','<svg width="54" height="54"')}</div></div>`)],
  fine:'Article I: if it keeps you safe or sane, it belongs here.' };

EX['negotiables-pref'] = { id:'negotiables-pref', no:'2–3', title:'Negotiables <i>&amp; Preferences</i>', sub:'Articles II and III: where you are free to flex and free to want.',
  blocks:[N('rules','<b>Negotiables</b> are things you are willing to discuss and compromise on given care and effort. <b>Preferences</b> are the lovely extras: you can want them without making them tests.',{label:'Definitions'}),
    BX('Article II · Negotiables', [CK('',['Where we live, and for how long','How we split time between friends and family','Pace of moving in, meeting parents, planning trips','Finances: how we share costs']),L('What I would be willing to flex on, and what I&rsquo;d need in return:',{n:3})],{cls:'dbl'}),
    BX('Article III · Preferences', [CK('',['Height, hair, style, whatever I find swoon-worthy','Hobbies in common','Zodiac compatibility (if that&rsquo;s your thing)','Sense of humor, a way with a playlist']),L('Preferences I may be mistaking for requirements:',{n:3})],{cls:'dbl'}),
    SL('How rigid am I, at the moment?','all hard lines','all open doors'),
    L('A preference I could release if the right person appeared:',{tag:'Loosen',g:1})],
  fine:'Preferences are the sprinkles. Don’t mistake them for the cake.' };

EX['dealbreakers-ick'] = { id:'dealbreakers-ick', no:'4–5', title:'Dealbreakers <i>&amp; The Ick List</i>', sub:'Articles IV and V: what ends it, and what merely makes you shudder.',
  blocks:[N('rules','A <b>dealbreaker</b> is a specific, observable behavior or circumstance that ends things for you, no matter the chemistry. An <b>ick</b> is a sudden, often irrational recoil. Be honest about which is which.',{label:'Definitions'}),
    BX('Article IV · Dealbreakers', [T(['Observable behavior or circumstance','Because…'],6,{cls:'tall',w:['3in','']})],{cls:'dbl'}),
    BX('Article V · The Ick List', [RAW(`<div class="col" style="gap:.02in">${['','','','','',''].map(()=>`<div class="fx" style="gap:.08in;align-items:flex-end">${cb()}<span class="ln" style="flex:1;border-bottom:.6pt solid var(--gold);height:.28in"></span></div>`).join('')}</div>`),N('hand','funny is allowed. but circle the ones you suspect are protecting you from something ✎')],{cls:'dbl'}),
    L('The ick I most want to understand, and the story under it:',{tag:'Dig',g:1})],
  fine:'Dealbreakers are rules. Icks are weather. Know the difference.' };

// Flag registry factory
const REG = (id,no,color,name,ico,desc,examples,self,hint,extra) => ({ id, no, title:`${name} Flag <i>Registry</i>`, sub:desc,
  rules:'Log <b>observed behavior</b>: what you saw and heard, not what you concluded about their character or psychology. Date it. Notice repetition.',
  blocks:[RAW(`<div class="fx" style="gap:.14in;align-items:center;border:.75pt solid ${color};background:var(--paper);padding:.07in .12in;flex:none">${flagIcon(color)}<div><div class="lbl" style="color:${color}">${name} flag means</div><div class="body sm" style="margin-top:.02in">${hint}</div></div></div>`),
    PILLS(examples,{label:'Examples to jog your memory (behaviors, not diagnoses)'}),
    T(['Date','Who','What I observed','How I responded','Once / twice / pattern'],6,{cls:'tall',w:['.55in','.7in','','','.9in']}),
    BX('Mirror, mirror', [L(self,{n:3})],{cls:'blush'}),
    ...(extra||[]),
    N('hand',id==='red-reg'?'safety first: you are never required to rationalize, or stay near, behavior that scares or controls you.':'record it. then respond to the pattern, not the fantasy.')],
  fine:`${name}: note it, name it, respond to it.` });
EX['red-reg'] = REG('red-reg','6','#B92B42','Red','','Behaviors that conflict with safety, respect or your non-negotiables.',['Insults or mockery','Controlling who you see, what you wear, or your money','Pressuring after you said no','Lying about important things','Threats or intimidation','Blaming you for their reactions','Isolating you from support'],'Have I ever shown any of these behaviors, even once, under stress? What was going on, and what would repair look like?','Red flags are not puzzles to solve. They are information. If you feel unsafe, contact trusted support or local services; this page is not a substitute for help.');
EX['yellow-reg'] = REG('yellow-reg','7','#B69860','Yellow','','Caution: pause, observe, ask. Could be context; could be a pattern.',['Inconsistent communication','Vague about intentions after several dates','Defensive when given feedback','Rarely asks about you','Moves very fast, then retreats','Repeatedly late without acknowledging it','Dismisses a boundary as &ldquo;a joke&rdquo;'],'Which yellow flags have I raised myself, and did I clearly communicate before I judged?','Yellow means: slow down, observe, and ask a direct, kind question. One data point is a note; a repeated data point is a pattern.');
EX['green-reg'] = REG('green-reg','8','#4F7D5C','Green','','Signs of respect, consistency and care.',['Follows through on what they say','Asks and remembers','States what they want, clearly','Disagrees respectfully','Kind to people with no power over them','Takes accountability without a speech'],'Which of these do I reliably offer in return? Where do I fall short?','Green means: the behavior matches the words, and it feels safe to be yourself. It is allowed to feel boring. Calm is not a lack of chemistry.');
EX['gold-reg'] = REG('gold-reg','9','#B69860','Golden','','Rare, unprompted, above-and-beyond: the behavior that makes you exhale.',['Repairs without being asked','Shows up in hard moments','Celebrates your wins plainly','Says &ldquo;I was wrong&rdquo; and changes','Same person in public and in private','Makes it safe to be fully you'],'Which golden flags would I be proud to offer a partner? Which have I earned from myself?','Golden flags are green flags with a track record. They don&rsquo;t prove perfection; they prove care.',[RAW(`<div class="ctr" style="flex:none"><span class="stamp gold">Keeper</span></div>`)]);

EX['boundaries-control'] = { id:'boundaries-control', no:10, title:'Boundaries <i>or Control?</i>', sub:'A sorting game with sharp edges.',
  rules:'Tick the label you think fits. A boundary describes <b>what you will do</b>; control dictates <b>what they must do</b>. Some depend on context, so mark &ldquo;depends&rdquo; and explain.',
  blocks:[RAW(`<table class="tbl"><tr><th>Statement</th><th style="width:.52in">Bound.</th><th style="width:.52in">Control</th><th style="width:.58in">Depends</th></tr>${['&ldquo;If plans are cancelled twice without notice, I stop making plans.&rdquo;','&ldquo;Delete your social media.&rdquo;','&ldquo;I need to know if you&rsquo;re seeing other people before we&rsquo;re intimate.&rdquo;','&ldquo;I&rsquo;m leaving if you yell during arguments.&rdquo;','&ldquo;You&rsquo;re not allowed to see your ex-friends.&rdquo;','&ldquo;I need your location sharing on at all times.&rdquo;','&ldquo;I won&rsquo;t keep dating someone who dismisses my feelings.&rdquo;'].map(s=>`<tr><td style="font-size:10pt;height:.34in">${s}</td><td style="text-align:center">${cb()}</td><td style="text-align:center">${cb()}</td><td style="text-align:center">${cb()}</td></tr>`).join('')}</table>`),
    N('edu','<b>Our take:</b> 1, 4, 7 are boundaries; 2, 5, 6 are control; 3 is a reasonable request for information that can be a boundary. And yes, sometimes it depends. Look at who bears the cost, and whether a choice is being <i>made</i> or <i>removed</i>.',{label:'Answer key (don&rsquo;t peek)',review:true}),
    T(['A boundary I hold','If it&rsquo;s crossed, I will…','Where I need practice'],4,{cls:'tall'}),
    L('A time I called control a boundary, or let someone call a boundary &ldquo;controlling&rdquo;:',{tag:'Real life',g:1})],
  fine:'A boundary is a door you close; a rule is a door you lock from outside.' };

EX['standards-entitlement'] = { id:'standards-entitlement', no:11, title:'Standards <i>or Entitlement?</i>', sub:'Both can sound confident. Only one comes with reciprocity.',
  rules:'For each standard you hold, write what you offer in return. Then run the reciprocity test.',
  blocks:[T(['A standard I hold','What I offer in return','Passes reciprocity?'],6,{cls:'tall',w:['2.4in','2.1in','']}),
    COL(STACK([H2('Standards sound like'),CK('',['&ldquo;I need…&rdquo; with no threat attached','Clear, specific, consistent','Open to hearing your needs too','Tied to my values, not a checklist'])]),STACK([H2('Entitlement sounds like'),CK('',['&ldquo;They should just know…&rdquo;','Rules for them, exceptions for me','Needs measured by what I get','No room for their limits or humanity']) ])),
    L('A standard I&rsquo;m keeping, because I can honestly offer it too:',{tag:'Keep',n:3}),
    L('A standard I&rsquo;m rewording, because it&rsquo;s secretly a demand:',{tag:'Reword',g:1})],
  fine:'High standards are generous when they’re mutual.' };

EX['ick-or-avoidance'] = { id:'ick-or-avoidance', no:12, title:'Is It an Ick, <i>or Am I Avoiding Intimacy?</i>', size:'xs', sub:'A flow chart for the moment you want to bolt.',
  rules:'Answer each question in order. Your instinct is data; so is your fear. This isn&rsquo;t about talking you out of your preferences. It&rsquo;s about knowing which voice is talking.',
  blocks:[RAW(`<div class="col" style="gap:.04in;flex:1;min-height:0">${[
    ['What exactly did I see or hear?','Describe behavior, not a feeling.'],
    ['Does it conflict with a value or non-negotiable, or only with my taste?',''],
    ['Did it show up right when things got closer or more serious?',''],
    ['Have I had this same ick with several different people?',''],
    ['If I stayed, what am I afraid would happen?',''],
    ['Could I say it to them kindly and see what they do?','']].map((q,i)=>`<div class="box" style="display:flex;flex-direction:column;gap:.03in;padding:.07in .12in;flex:1;min-height:0"><div class="prompt" style="font-size:10.8pt"><b>${i+1}</b>${q[0]}${q[1]?`<span class="hand" style="font-size:9pt">${q[1]}</span>`:''}</div><div class="lines n1" style="flex:1"></div></div>${i<5?`<div class="ctr" style="height:.1in;line-height:.1in;color:var(--gold);flex:none">${A.use('i-diamond','ico g').replace('<svg','<svg style="width:.09in;height:.09in"')}</div>`:''}`).join('')}</div>`),
    PILLS(['A real mismatch','A fear in disguise','Too soon to tell','Both, honestly'],{label:'Tentative verdict'}),
    N('imp','Not every ick is avoidance; some are your instincts doing their job. And never override a sense of danger or disrespect in the name of &ldquo;working on your fear.&rdquo;',{label:'A caution'})],
  fine:'The ick is a smoke alarm. Sometimes it’s the fire; sometimes it’s toast.', review:true };

EX['reciprocity'] = { id:'reciprocity', no:13, title:'The Reciprocity <i>Agreement</i>', sub:'Not a contract. A conversation with a signature line.',
  rules:'Fill in the left column alone. Later, if it feels right, share it with someone you&rsquo;re dating and let them fill in theirs. Compare, don&rsquo;t convict.',
  blocks:[T(['Area','What I offer','What I ask','What I&rsquo;m still figuring out'],[['Communication'],['Time &amp; attention'],['Effort &amp; planning'],['Affection'],['Honesty'],['Support in hard seasons'],['Space &amp; independence'],['Money &amp; practicalities']],{rl:true,cls:'tall',w:['1.05in','','','']}),
    L('The one area where I give more than I receive, and what I want to do about it:',{tag:'Imbalance',n:3}),
    L('The one area where I could give more:',{tag:'Growth',n:2}),
    RAW(`<div class="frow" style="align-items:flex-end;flex:none;gap:.2in"><div><div class="sigline"></div><div class="sigcap">Me</div></div><div style="flex:.55"><div class="sigline"></div><div class="sigcap">Date</div></div><div><div class="sigline"></div><div class="sigcap">Them (if shared)</div></div><div style="flex:none;width:.6in">${A.waxSeal('FTHR').replace('<svg','<svg width="54" height="54"')}</div></div>`)],
  fine:'Reciprocity is not tit for tat; it’s mutual generosity, made visible.' };

/* ============================ SECTION III — THE PROJECTS ============================ */
D.III = {
  essayTitle:'The drawer marked &ldquo;Pending&rdquo;',
  essay:['Every romantic archive has a drawer marked <i>Pending</i>. Inside: the one who was going to change, the one who was almost ready, the one who was &ldquo;so close&rdquo; to being everything, if only we waited, explained, encouraged, financed, forgave. We called them projects because we treated them as renovations: good bones, a little water damage, tremendous potential.',
         'This section opens the drawer, not to prosecute the people inside (this isn&rsquo;t a trial) but to understand the investor. Why did I fund it? What did I imagine it would be worth? Where did I bring the same blueprint to a different address? &ldquo;Project&rdquo; is a joke at our own expense, and, yes, a gentle accusation.',
         'Take the folders out one at a time. Read them like a detective who happens to love the suspect. Then file them, with dignity.'],
  quote:'Potential is not a personality trait.',
  edu:'<b>Potential</b> describes what someone might become. <b>Behavior</b> describes what they currently do. Both are real, but only one can be dated. These exercises ask you to look at <i>both sides</i> of the file: what you observed, and the role you played. Seeing your role never means you caused someone else&rsquo;s mistreatment.',
  fine:'Contents of this section may be classified as “closure.”',
  review:true,
  closing:{ title:'The Archive, <i>Filed</i>', sub:'Close the folders. Keep the lessons.',
    blocks:[L('What the investor in me wanted from every project:',{tag:'Motive',g:1}),L('The one lesson that shows up in every file:',{tag:'Thread',g:1}),L('A new rule for how I evaluate potential in the future:',{tag:'New policy',g:1}),L('What I forgive myself for:',{tag:'Absolution',n:3})] },
  inter:{ quote:'You are not required to renovate every house that is merely beautiful from the street.', line:'Walk past a few. Lock your own door.', stickers:[{t:'Case closed',i:'i-check'},{t:'Invoice paid',i:'i-star'},{t:'Lesson logged',i:'i-key'},{t:'Evidence reviewed',i:'i-scale'},{t:'Not a project',i:'i-heart'},{t:'Moved on (mostly)',i:'i-flag'}], fine:'Stickers do not constitute legal closure.' },
  free:{ title:'Case <i>Notes</i>', sub:'Overflow, afterthoughts and things that came up at 3 a.m.', hand:'add as many details as you need — nobody is cross-examining you here', fine:'Confidential: for your eyes only.', style:'' }
};

EX['case-index'] = { id:'case-index', no:0, kick:'The Archive', title:'The Case <i>Registry</i>', sub:'An index of every file in the archive.',
  rules:'Log each former romantic interest under an alias, or initials. Number them in the order you filed them. Use this to find files quickly and to see the whole archive at a glance.',
  blocks:[RAW(`<div class="fx" style="gap:.12in;align-items:center;flex:none"><span class="stamp">Confidential</span><span class="fine">Aliases only, please. This is your archive, not a group chat.</span></div>`),
    T(['Case #','Alias','From – to','One line summary','Status','File p.'],8,{cls:'tall',w:['.5in','.9in','.8in','','.65in','.4in']}),
    PILLS(['Closed','Open (be honest)','Archived','Under review'],{label:'Status key'}),
    L('What I notice when I see the whole archive in one table:',{tag:'First impression',g:1}),
    N('hand','you are not the sum of your case files. you’re the one who read them.')],
  fine:'Filed under: lessons.' };

const caseFile = {
 L: (n)=>chrome(n, `<div class="pg" style="gap:.1in">
  <div class="fx" style="gap:.1in;align-items:flex-end;flex:none"><div class="folder-tab">Case File · intake</div><div style="flex:1;border-bottom:.75pt solid var(--gold)"></div></div>
  <div class="folder" style="flex:1;display:flex;flex-direction:column;gap:.09in;min-height:0;margin-top:-.1in;padding-top:.18in">
    <div class="confid"><span class="stamp" style="font-size:7pt">Confidential</span></div>
    <div class="kicker" style="padding-right:1.2in">Exercise 01 · The Projects</div>
    <div class="h1 sm">Former Project <i>Report</i></div>
    <div class="frow" style="gap:.16in;flex:none"><div class="col" style="gap:.03in;flex:1.3">${renderBlock(F('Case no.'))}${renderBlock(F('Project name / alias'))}${renderBlock(F('From – to'))}${renderBlock(F('Time invested (months, trips, birthdays)'))}</div>
      <div class="polaroid" style="width:1.2in;height:1.38in;transform:rotate(3deg);flex:none"><div class="ph">Optional<br>photo</div><div class="cap2"></div><div class="tape" style="left:.2in;top:-.1in;width:.6in"></div></div></div>
    <div class="wr" style="flex:none"><div class="prompt"><b>Initial expectations</b>What I hoped this would be</div><div class="lines n3"></div></div>
    <div class="wr" style="flex:none"><div class="prompt"><b>Actual outcomes</b>What it truly was, in observable terms</div><div class="lines n3"></div></div>
    ${renderBlock(CK('Unhealthy responsibilities I assumed (tick)',['Emotional manager','Free therapist','Financial safety net','Social secretary &amp; planner','Self-esteem repair crew','Mind reader','Peacekeeper at any cost',{t:'other:'}],{two:true}))}
    <div class="wr grow"><div class="prompt"><b>Evidence log</b>Facts, dates, quotes, pages from the invoice</div><div class="lines"></div></div>
  </div></div>`, {tpl:'casefile-L', fine:'Case file continues overleaf.'}),
 R: (n)=>chrome(n, `<div class="pg" style="gap:.1in">
  <div class="fx" style="gap:.1in;align-items:flex-end;flex:none"><div style="flex:1;border-bottom:.75pt solid var(--gold)"></div><div class="folder-tab">Findings</div></div>
  <div class="folder" style="flex:1;display:flex;flex-direction:column;gap:.1in;min-height:0;margin-top:-.1in;padding-top:.18in">
    <div class="kicker">Former Project Report · findings</div>
    <div class="wr grow"><div class="prompt"><b>Why I stayed</b>The honest answer, not the flattering one</div><div class="lines"></div></div>
    <div class="wr grow"><div class="prompt"><b>How I contributed to the dynamic</b><span class="hand">patterns, not blame. my contribution never excuses mistreatment.</span></div><div class="lines"></div></div>
    <div class="wr grow"><div class="prompt"><b>What I learned</b></div><div class="lines"></div></div>
    <div class="wr grow"><div class="prompt"><b>What I would do differently</b><span class="hand">observable behavior, please</span></div><div class="lines"></div></div>
    <div class="fx" style="gap:.14in;align-items:center;flex:none"><div class="lbl">Case status</div><div class="pills">${['Closed','Reopened (don’t)','Pending (be honest)'].map(x=>`<span class="pill">${x}</span>`).join('')}</div><div style="flex:1"></div><span class="stamp merlot" style="font-size:7pt">Filed</span></div>
  </div></div>`, {tpl:'casefile-R', fine:'Findings are provisional. People and perspectives evolve.'})
};
EX['case-file-1'] = { id:'case-file-1', no:1, pages:[{render:caseFile.L},{render:caseFile.R}] };
EX['case-file-2'] = { id:'case-file-2', no:1, pages:[{render:caseFile.L},{render:caseFile.R}] };

EX['invoice'] = { id:'invoice', no:2, render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
  ${head({kicker:'Exercise 02 · The Projects', title:'The Emotional <i>Invoice</i>', sub:'An itemized accounting of what you invested, and what you got back.', size:'sm'})}
  <div style="display:flex;gap:.2in;flex:1;min-height:0">
   <div class="receipt" style="flex:1.7;display:flex;flex-direction:column;gap:.04in;min-height:0">
    <div class="tape" style="top:-.1in;left:1.3in"></div>
    <div style="text-align:center"><div style="font:700 9pt var(--f-text);letter-spacing:.2em">FTHR · ACCOUNTS</div><div style="font:italic 8pt var(--f-serif)">Emotional Bookkeeping Dept. · est. in hindsight</div><div style="border-bottom:1pt dashed var(--ink-45);margin:.05in 0"></div></div>
    <div class="fx" style="gap:.12in;font:7pt var(--f-text)"><div class="field" style="flex:1"><span class="lbl">INVOICE NO.</span><span class="ln"></span></div><div class="field" style="flex:1.2"><span class="lbl">BILLED TO (ALIAS)</span><span class="ln"></span></div></div>
    <div class="fx" style="gap:.12in"><div class="field" style="flex:1"><span class="lbl">FROM</span><span class="ln"></span></div><div class="field" style="flex:1"><span class="lbl">TO</span><span class="ln"></span></div></div>
    <div style="border-bottom:1pt dashed var(--ink-45);margin:.04in 0"></div>
    ${[['EMOTIONAL',['Waiting for replies (hrs)','Overthinking (nights)','Hope, extended on credit','Peace of mind, forfeited']],['FINANCIAL',['Dates, trips & gifts','Loans / covering costs','Subscriptions I kept alive']],['TIME',['Weeks / months invested','Weekends set aside','Friends I rescheduled']]].map(([h,rows])=>`<div style="font:700 7pt var(--f-text);letter-spacing:.2em;margin-top:.03in">${h}</div>${rows.map(r=>`<div class="rrow"><span>${r}</span><span class="dots"></span><span class="amt"></span></div>`).join('')}`).join('')}
    <div style="border-bottom:1pt dashed var(--ink-45);margin:.04in 0"></div>
    <div class="rrow" style="font-weight:700"><span>SUBTOTAL INVESTED</span><span class="dots"></span><span class="amt"></span></div>
    <div class="rrow"><span>Return: joy &amp; memories (credit)</span><span class="dots"></span><span class="amt"></span></div>
    <div class="rrow"><span>Return: growth &amp; clarity (credit)</span><span class="dots"></span><span class="amt"></span></div>
    <div class="rrow" style="font-weight:700;font-size:9pt"><span>BALANCE DUE (TO MYSELF)</span><span class="dots"></span><span class="amt"></span></div>
    <div style="border-bottom:1pt dashed var(--ink-45);margin:.03in 0"></div>
    <div class="fx" style="gap:.1in;align-items:center;justify-content:space-between"><span style="font:italic 7.5pt var(--f-serif);max-width:2in">No refunds. Lessons are non-transferable. Thank you for your emotional business.</span><span class="stamp" style="font-size:7pt">Paid in full</span></div>
   </div>
   <div style="flex:1;display:flex;flex-direction:column;gap:.1in;min-width:0">
    <div class="sticky" style="flex:1;display:flex;flex-direction:column;min-height:0"><div class="lbl">Lessons gained · credits</div><div class="lines" style="flex:1"></div></div>
    <div class="box" style="flex:none"><span class="lbl">Was it worth it?</span><div style="margin-top:.04in">${renderBlock(CK('',['Joy','Growth','A good story','Mostly loss','Priceless clarity'],{}))}</div></div>
    <div class="wr" style="flex:.6"><div class="prompt" style="font-size:10pt"><b>Margin note</b>What I&rsquo;d never spend again:</div><div class="lines"></div></div>
   </div></div>
  <div class="note-hand" style="flex:none">price it honestly — then decide what your time, heart and money are worth next time ♡</div>
</div>`, {tpl:'invoice', fine:'Terms: payable in self-respect, upon reflection.'}) };

EX['potential-reality'] = { id:'potential-reality', no:3, title:'Potential <i>vs. Reality</i>', sub:'What was imagined, what was delivered.',
  rules:'Left: the potential you imagined or were promised. Right: what you consistently observed. Be kind to your past self; she, he or they were trying to be hopeful.',
  blocks:[RAW(`<div style="display:flex;gap:.06in;flex:1;min-height:0">
    <div style="flex:1;display:flex;flex-direction:column"><div class="box merlot ctr" style="padding:.06in"><span class="lbl" style="color:var(--blush)">The Potential · Promised</span></div><div style="flex:1;display:flex;flex-direction:column;gap:.06in;background:var(--paper);border:.75pt solid var(--gold);padding:.08in"><div class="lines" style="flex:1"></div></div></div>
    <div style="width:.3in;display:flex;flex-direction:column;justify-content:center;align-items:center;color:var(--gold)"><div style="writing-mode:vertical-rl;font:700 6pt var(--f-text);letter-spacing:.3em;text-transform:uppercase">versus</div>${A.use('i-diamond','ico g')}</div>
    <div style="flex:1;display:flex;flex-direction:column"><div class="box ctr" style="padding:.06in;background:var(--lipstick);border-color:var(--lipstick)"><span class="lbl" style="color:var(--parchment)">The Reality · Delivered</span></div><div style="flex:1;display:flex;flex-direction:column;gap:.06in;background:var(--paper);border:.75pt solid var(--gold);padding:.08in"><div class="lines" style="flex:1"></div></div></div></div>`),
    SL('The gap between the two, in my experience','tiny','canyon'),
    L('Why potential was so persuasive to me, and what I thought it would give me:',{tag:'The pull',n:4}),
    L('If I had judged only by behavior for the first 90 days, what would I have known?',{tag:'90-day rule',g:1}),
    N('hand','hope is lovely. just don’t let it do the hiring.')],
  fine:'Potential pays no rent.' };

EX['graveyard'] = { id:'graveyard', no:4, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 04 · The Projects', title:'Graveyard of <i>Excuses</i>', sub:'Here lie the justifications that kept me waiting.', size:'sm'})}
  ${renderBlock(N('rules','Give each excuse a proper burial. Write the excuse as a headstone, how long it served you, and what finally ended it.'))}
  <div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:.12in .16in;flex:1;min-height:0">
   ${[0,1,2,3,4,5].map(i=>`<div style="position:relative;display:flex;flex-direction:column;min-height:0"><svg viewBox="0 0 200 150" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><path d="M8 148V70C8 30 50 6 100 6s92 24 92 64v78z" fill="#FDF9F1" stroke="#671D35" stroke-width="1.4"/><path d="M16 148V72C16 38 54 16 100 16s84 22 84 56v76" fill="none" stroke="#B69860" stroke-width=".6"/></svg>
    <div style="position:relative;padding:.3in .22in .06in;display:flex;flex-direction:column;gap:.015in;flex:1;min-height:0"><div class="ctr" style="font:700 5.2pt var(--f-text);letter-spacing:.3em;color:var(--lipstick)">R.I.P.</div><div class="field"><span class="lbl" style="font-size:5.2pt">Excuse</span><span class="ln" style="height:.2in"></span></div><div class="field"><span class="lbl" style="font-size:5.2pt">Served</span><span class="ln" style="height:.2in"></span></div><div class="field"><span class="lbl" style="font-size:5.2pt">Cause of death</span><span class="ln" style="height:.2in"></span></div></div></div>`).join('')}
  </div>
  <div class="wr" style="flex:none"><div class="prompt"><b>Eulogy</b>The excuse I still reach for, and what I&rsquo;d say to bury it:</div><div class="lines n3"></div></div>
</div>`, {tpl:'graveyard', fine:'Excuses are just lies with a good publicist.'}) };

EX['pattern-detector'] = { id:'pattern-detector', no:5, title:'Romantic Pattern <i>Detector</i>', sub:'Cross-reference your cases. Look for the thread.',
  rules:'Fill in a column for each project (use aliases). Then circle repeats across two or more. Patterns in <i>them</i> are information about your choices; patterns in <i>you</i> are information about your growth.',
  blocks:[T(['','Project A','Project B','Project C','Project D'],[['How it began'],['What drew me in'],['What I overlooked'],['My role'],['How it ended'],['A feeling I knew']],{rl:true,cls:'xt',w:['.95in','','','','']}),
    CK('Repeat offenders. Tick the patterns that appear more than once:',['I overlooked early signs because the chemistry was strong','I became caretaker, manager or rescuer','I avoided saying what I wanted','I chose intensity over steadiness','I stayed after I knew','I left before it could hurt me','I confused being needed with being loved','I minimized my needs to seem &ldquo;low maintenance&rdquo;'],{two:true}),
    COL(L('The common thread in who I chose:',{tag:'Them',n:3}),L('The common thread in how I showed up:',{tag:'Me',n:3})),
    L('The new thing I&rsquo;ll try the next time the pattern appears:',{tag:'Pattern interrupt',g:1})],
  fine:'If it keeps happening in different outfits, it’s probably the same story.' };

EX['plot-twist'] = { id:'plot-twist', no:6, title:'Was I the <i>Plot Twist?</i>', sub:'Write the chapter from the other side of the table.',
  rules:'You are not the villain and you are not the victim in every story. This is an attempt to read your own history with fairness. If someone harmed you, you may skip or soften this page. Your safety comes first.',
  blocks:[RAW(`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.07in;flex:none">${['Setup','Rising action','The twist','Resolution'].map((t,i)=>`<div class="box ctr" style="padding:.06in .04in"><span class="lbl">Act ${['I','II','III','IV'][i]}</span><div class="h3" style="font-size:11pt">${t}</div></div>`).join('')}</div>`),
    L('How the story goes from <b>their</b> side, told fairly and without caricature:',{tag:'Their chapter',n:5}),
    CK('Where I might have been the surprise ending:',['I gave mixed signals','I left things unsaid until it was too late','I over-promised and under-communicated','I used silence as an answer','I wasn&rsquo;t honest about what I wanted','I didn&rsquo;t realize I was a placeholder'],{two:true}),
    L('What I would want to apologize for, or be honest about now:',{tag:'The honest part',n:4}),
    L('Where they were the plot twist for me, and I wasn&rsquo;t the cause:',{tag:'Not me',g:1}),
    N('imp','Reading your role honestly is not the same as blaming yourself for someone&rsquo;s choices, cruelty or control. Both can be true.',{label:'Reminder'})],
  fine:'Every story has more than one narrator.' };

EX['exit-interview'] = { id:'exit-interview', no:7, title:'Exit <i>Interview</i>', sub:'Thank you for your time in this position.',
  rules:'Treat the relationship like a role you&rsquo;re leaving. Be candid, be fair. Ratings describe <b>your experience</b>, not the person&rsquo;s worth.',
  blocks:[RAW(`<div class="frow" style="gap:.18in;flex:none"><div class="field"><span class="lbl">Position held</span><span class="ln"></span></div><div class="field"><span class="lbl">Tenure</span><span class="ln"></span></div></div>`),
    CK('Reason for leaving (tick all)',['Values or life-direction mismatch','Different pace or intentions','Communication broke down','Safety or respect was compromised','Lost the spark','I outgrew the role','Timing','It&rsquo;s complicated',{t:'other:'}],{two:true}),
    HG(['Communication','Respect','Effort on both sides','Joy &amp; play','Feeling safe to be myself'],{}),
    PILLS(['Yes, with changes','Only after real growth','No','Not applicable'],{label:'Would I reopen this position?'}),
    L('The best of it, and what I want to carry forward:',{tag:'Highlights',n:3}),
    L('The hardest part, and what I wish had been different:',{tag:'Difficulties',n:3}),
    L('Advice to my next candidate (future me):',{tag:'Handoff',g:1})],
  fine:'We wish them all the best in their future endeavors. Mostly.' };

EX['lessons-twice'] = { id:'lessons-twice', no:8, title:'Lessons I Refuse <i>to Learn Twice</i>', size:'xs', sub:'A hall of plaques, engraved in your own handwriting.',
  rules:'Each lesson gets a plaque. State it as a plain sentence, name the evidence, and write the new behavior that replaces the old one.',
  blocks:[RAW(`<div class="col" style="gap:.09in;flex:1;min-height:0">${[1,2,3,4,5].map(i=>`<div class="box dbl" style="flex:1;display:grid;grid-template-columns:.4in 1fr;gap:.1in;align-items:start;min-height:0;padding:.07in .12in"><div style="font:italic 500 22pt/1 var(--f-display);color:var(--lipstick)">${i}</div><div class="col" style="gap:.02in;min-height:0"><div class="field"><span class="lbl">The lesson</span><span class="ln" style="height:.26in"></span></div><div class="field"><span class="lbl">The evidence</span><span class="ln" style="height:.26in"></span></div><div class="field"><span class="lbl">The new behavior</span><span class="ln" style="height:.26in"></span></div></div></div>`).join('')}</div>`),
    RAW(`<div class="fx" style="align-items:center;justify-content:center;gap:.14in;flex:none">${A.use('i-star','ico g')}<span class="quote" style="font-size:13pt">Same lesson, different last name: not today.</span>${A.use('i-star','ico g')}</div>`)],
  fine:'Learning twice is called a pattern. Learning once is called growth.' };

EX['archive-wall'] = { id:'archive-wall', no:9, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exhibit wall · The Projects', title:'The Archive <i>Wall</i>', sub:'Photographs, tickets, receipts, the napkin with the phone number.', size:'sm'})}
  ${renderBlock(N('rules','Pin or glue a keepsake in each frame. Caption honestly: what it meant, what it cost, what it taught. Not every memory needs to be thrown out. Some can just be filed.'))}
  <div class="collage" style="flex:1;min-height:0">
   <div class="polaroid" style="left:0;top:.06in;width:2in;height:2.4in;transform:rotate(-3deg)"><div class="ph">photo / print</div><div class="cap2"></div><div class="tape" style="left:.6in;top:-.1in"></div></div>
   <div class="ticket" style="right:.05in;top:.1in;width:2.2in;height:.9in;transform:rotate(3deg)"><div class="lbl">Ticket stub</div><div class="lines n2" style="margin-top:.05in"></div></div>
   <div class="receipt" style="left:2.05in;top:1.1in;width:1.5in;height:1.55in;transform:rotate(2deg);padding:.1in"><div class="lbl" style="color:var(--ink)">Receipt</div><div class="memo" style="height:.9in;margin-top:.06in">tape a receipt</div></div>
   <div class="polaroid" style="right:.05in;top:1.5in;width:1.75in;height:2.1in;transform:rotate(-4deg)"><div class="ph">photo / print</div><div class="cap2"></div><div class="tape gold" style="left:.5in;top:-.1in"></div></div>
   <div class="sticky" style="left:.02in;top:2.7in;width:2in;height:1.4in;transform:rotate(-2deg)"><div class="lbl">What this one taught me</div><div class="lines n3" style="margin-top:.05in"></div></div>
   <div class="sticky cream" style="right:.04in;bottom:.2in;width:2.1in;height:1.3in;transform:rotate(2deg)"><div class="lbl">Handwritten note / napkin</div><div class="lines n3" style="margin-top:.05in"></div></div>
   <div class="memo" style="left:2.2in;bottom:.1in;width:1.35in;height:1.25in;transform:rotate(-2deg)">memento<br>(pressed flower,<br>wristband…)</div>
  </div></div>`, {tpl:'archive-wall', fine:'Some memories belong in the archive, not on the altar.'}) };

module.exports = { EX, D };
