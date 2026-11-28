const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};

/* ============================ SECTION VIII — THE EMOTIONAL COURTROOM ============================ */
D.VIII = {
  essayTitle:'Due process for the heart',
  essay:['In the court of your own mind there is a judge who rules instantly, a prosecutor who has never lost a case, and a star witness, your anxiety, who was nowhere near the scene. Verdicts arrive before the evidence does. We call it intuition, or instinct, or <i>I just know</i>, and then we text accordingly.',
         'This section is about due process for the heart. Your feelings are never on trial: they are always admitted into evidence, exactly as felt. What we cross-examine is the <b>story</b> built on top of them. Be the kind of judge you&rsquo;d want: patient, curious, fair, and fair to yourself too.'],
  quote:'Your feelings are valid. Your interpretation is subject to cross-examination.',
  edu:'In these pages, a <b>fact</b> is what a camera could record. An <b>assumption</b> is what you added. A <b>feeling</b> is real regardless of either. <b>Projection</b> is the tendency to see in others something that is also in us. These are everyday reflection tools, not clinical assessments.',
  eduLabel:'Court vocabulary', review:true,
  fine:'All rise. Please silence your inner monologue.',
  closing:{ title:'Court <i>Adjourned</i>', sub:'The record of proceedings, in your own words.',
    blocks:[L('The most useful distinction I learned in this section (facts / assumptions / feelings):',{tag:'The ruling',g:1}),L('A story I used to treat as fact:',{tag:'Overruled',g:1}),L('A conversation I am now ready to have, and the first sentence I&rsquo;ll use:',{tag:'The motion',g:1}),L('What I promise to the other person&rsquo;s humanity, and to my own:',{tag:'The oath',n:3})] },
  inter:{ over:'recess', quote:'Objection: that is a story, not a fact.', line:'Court is in recess. Take a walk. Drink some water. Return when you are fair.', stickers:[{t:'Sustained',i:'i-check'},{t:'Overruled',i:'i-scale'},{t:'Objection!',i:'i-flag'},{t:'Verdict reached',i:'i-star'},{t:'Case dismissed',i:'i-key'},{t:'Court adjourned',i:'i-heart'}], fine:'Stickers are admissible as evidence of growth.' }
};

EX['court-rules'] = { id:'court-rules', no:0, render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
  ${head({kicker:'Before you enter · The Emotional Courtroom', title:'Rules of <i>the Court</i>', sub:'Read these first. They matter more than any worksheet.', size:'sm'})}
  <div class="frow" style="gap:.18in;align-items:center;flex:none"><div style="flex:none;width:1.2in">${A.ladyJustice().replace('<svg','<svg style="width:1.2in;height:2.05in"')}</div>
   <div class="col" style="gap:.07in;flex:1">${['Feelings are always admitted into evidence, exactly as felt.','Interpretations are subject to cross-examination.','The verdict must respect your feelings, the facts, and the other person&rsquo;s humanity.','The court is adjourned immediately if you are unsafe.'].map((r,i)=>`<div class="clause" style="grid-template-columns:.28in 1fr"><div class="no">${i+1}</div><div class="d" style="color:var(--ink);font-size:10.8pt">${r}</div></div>`).join('')}</div></div>
  <div class="important" style="flex:none"><span class="lbl">Important note · please read</span><div class="body" style="margin-top:.04in;font-size:10.8pt">Accountability does <b>not</b> require you to doubt evidence of mistreatment, or to excuse harmful behavior. If someone has threatened, controlled, humiliated, coerced or harmed you, <b>the evidence is the evidence</b>. Exhibit D (alternative explanations) is for ambiguous moments: a short text, a cool tone, a canceled plan. It is never for patterns of harm. You are not responsible for another person&rsquo;s abuse, and nothing in this section says otherwise.</div></div>
  <div class="box dbl" style="flex:none"><span class="lbl">When to bring in a different kind of court</span><div class="body sm" style="margin-top:.03in">If you aren&rsquo;t sure whether what you&rsquo;re experiencing is mistreatment, talk to a trusted friend, counselor or support service. If you are in danger, contact local emergency services. [Insert vetted regional resources before print.]</div></div>
  <div class="col" style="gap:.04in;flex:1;min-height:0"><div class="lbl">Order of proceedings</div>
   <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:.05in;flex:none">${['The incident','Exhibits A–C: facts, assumptions, feelings','Exhibit D: other explanations','Exhibits E–F: my role, the evidence','The verdict','The response'].map((t,i)=>`<div class="box ctr" style="padding:.05in .03in;font:600 7pt/1.2 var(--f-text);color:var(--merlot)"><div style="font:italic 600 14pt var(--f-display);color:var(--lipstick)">${i+1}</div>${t}</div>`).join('')}</div>
   <div class="wr grow"><div class="prompt"><b>Before I begin</b>What do I most hope this court will prove, and could I live with a different verdict?</div><div class="lines"></div></div></div>
</div>`, {tpl:'court-rules', fine:'Justice is blind. Your feelings are not.', cls:''}), review:true };

const exh = (tag,q,lines,extra='')=>`<div class="exh" style="flex:${lines}"><span class="tag">${tag}</span><div class="q">${q}</div><div class="lines" style="flex:1"></div>${extra}</div>`;
const courtL = (n,ctxCase)=>chrome(n, `<div class="pg" style="gap:.16in">
  <div class="court-head" style="flex:none"><div class="fx" style="justify-content:center;gap:.14in;align-items:center">${A.use('i-scale','ico g').replace('<svg','<svg style="width:.26in;height:.26in"')}<div class="t">The Emotional Courtroom</div>${A.use('i-scale','ico g').replace('<svg','<svg style="width:.26in;height:.26in"')}</div><div class="cap" style="margin-top:.03in;color:var(--gold)">Case report · feelings v. interpretation</div></div>
  <div class="frow" style="gap:.2in;flex:none"><div class="field" style="flex:1"><span class="lbl">Case no.</span><span class="ln"></span></div><div class="field" style="flex:1"><span class="lbl">Date</span><span class="ln"></span></div></div>
  <div class="wr" style="flex:.8"><div class="prompt"><b>The incident</b>What happened, in one or two sentences?</div><div class="lines" style="flex:1"></div></div>
  ${exh('Exhibit A · Observable facts','What a camera or tape recorder would capture. No adjectives, no mind-reading.',1.7)}
  ${exh('Exhibit B · My assumptions','The story I added: what I think they meant, felt, wanted.',1.6)}
  ${exh('Exhibit C · My emotional reaction','What I felt and where. Always admitted.',1.5,`<div class="fx" style="justify-content:space-between;align-items:center;margin-top:.04in"><span class="lbl">Intensity</span><span class="hearts sm">${H5(5)}</span></div>`)}
</div>`, {tpl:'courtroom-L', fine:'Case file continues on the facing page.'});
const courtR = (n)=>chrome(n, `<div class="pg" style="gap:.17in">
  ${exh('Exhibit D · Alternative explanations','Three other things that could be true. At least one must be generous, one neutral.',1.65,`<div class="fx" style="gap:.2in;font:italic 600 11pt var(--f-display);color:var(--lipstick);margin-top:.03in"><span>1.</span><span>2.</span><span>3.</span></div>`)}
  ${exh('Exhibit E · My involvement','My part: my words, tone, expectations, history. (Not blame; context.)',1.4)}
  <div class="exh" style="flex:1.6"><span class="tag">Exhibit F · Evidence</span><div class="cols2" style="gap:.16in;flex:1;margin-top:.1in;min-height:0"><div class="wr grow"><div class="lbl" style="color:#4F7D5C">Supports my interpretation</div><div class="lines"></div></div><div class="wr grow"><div class="lbl" style="color:var(--lipstick)">Contradicts it</div><div class="lines"></div></div></div></div>
  <div class="verdict" style="flex:1.7;display:flex;flex-direction:column;gap:.04in;min-height:0"><div class="t">The Verdict</div><div class="fine ctr">A response that respects my feelings, the facts, and the other person&rsquo;s humanity.</div>
    <div class="lines" style="flex:1"></div>
    <div class="pills" style="justify-content:center">${['Ask a question','Share a feeling','Set a boundary','Let it go','Seek support','Respond later'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>
    <div class="fx" style="justify-content:space-between;align-items:flex-end"><div class="field" style="flex:1"><span class="lbl">Signed</span><span class="ln"></span></div><span class="stamp" style="margin-left:.2in">Verdict reached</span></div></div>
  <div class="fine" style="flex:none">If Exhibits A–F reveal a pattern of harm, the verdict is not &ldquo;try harder.&rdquo; See the note on page 163.</div>
</div>`, {tpl:'courtroom-R', fine:'This court respects the right to remain emotional.'});
EX['courtroom-1'] = { id:'courtroom-1', no:1, pages:[{render:courtL},{render:courtR}] };
EX['courtroom-2'] = { id:'courtroom-2', no:1, pages:[{render:courtL},{render:courtR}] };

EX['projection'] = { id:'projection', no:2, title:'Projection <i>Detector</i>', sub:'Is it about them, or is it a mirror with their face on it?',
  rules:'Use when you notice a strong judgment. Note the accusation, then test it against the facts and your own history. It might be accurate, partly accurate, or about something else entirely.',
  blocks:[CK('Signs I might be projecting',['My reaction is bigger than the facts','I&rsquo;m certain I know what they think','I feel this with several different people','The trait also makes me uncomfortable in myself','I&rsquo;m using &ldquo;always&rdquo; or &ldquo;never&rdquo;','I&rsquo;m keeping score'],{two:true}),
    T(['The accusation','The feeling underneath','The request I could make'],[['<span class="hand sm">&ldquo;You never care.&rdquo;</span>','<span class="hand sm">I feel unimportant.</span>','<span class="hand sm">Can we plan one evening together?</span>'],[''],[''],['']],{cls:'xt',w:['1.7in','1.7in','']}),
    L('Where might a smaller version of this live in me?',{tag:'Turn the lens',n:3}),
    L('What is actually <b>in evidence</b> (observable)?',{tag:'Facts',n:3}),
    L('How I&rsquo;ll respond differently:',{tag:'Response',g:1}),
    N('hand','projection explains a feeling. it doesn’t erase a fact. ✎')],
  fine:'Not everything you notice is about you. But some of it is.', review:true };

EX['intuition-anxiety'] = { id:'intuition-anxiety', no:3, title:'Intuition <i>or Anxiety?</i>', sub:'Two voices, one body. Learn their accents.',
  rules:'Rough heuristics, not rules: intuition often feels specific, calm and persistent; anxiety often feels urgent, global and hungry for reassurance. Both can be true. Both deserve attention.',
  blocks:[F(['The situation',3]),
    T(['Intuition tends to be…','Anxiety tends to be…','Which fits today?'],[['Specific &amp; tied to observed behavior','Vague, catastrophic, &ldquo;what if&rdquo;'],['Calm, even when the message is hard','Urgent, racing, body on alert'],['Steady after rest, food &amp; sleep','Spikes with scrolling, silence or checking'],['Satisfied by information','Never satisfied by reassurance']],{cls:'xt',w:['2in','2in','']}),
    L('What exactly am I picking up on? List only what I observed:',{tag:'The signal',n:3}),
    L('If a good friend described this situation, what would I tell them?',{tag:'Outside view',n:3}),
    CK('My action ladder',['Take care of my body first: water, food, sleep, air','Ask a direct, kind question','Observe for a few more data points','Decide or set a boundary, and note what I&rsquo;m basing it on']),
    L('What I am choosing, and what would change my mind:',{tag:'Decision',g:1}),
    N('imp','This is not a diagnostic tool. If anxiety is making daily life hard, consider speaking with a licensed professional. And if your gut says you&rsquo;re unsafe, act on it first and analyze later.',{label:'Please note',review:true})],
  fine:'Trust your gut. Verify with your eyes.', review:true };

EX['unsent-text'] = { id:'unsent-text', no:4, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 04 · The Emotional Courtroom', title:'The Unsent <i>Text</i>', sub:'Write the message. Then write the one you could actually send.', size:'sm'})}
  ${renderBlock(N('rules','Draft everything here first. Wait the interval. Then choose: send, rewrite, or delete.'))}
  <div class="cols3" style="gap:.1in;flex:1;min-height:0">${[['Draft 1','the raw one','var(--lipstick)'],['Draft 2','the honest one','var(--merlot)'],['Draft 3','the one I could send','var(--gold)']].map(([t,s,c])=>`<div style="display:flex;flex-direction:column;border:1.3pt solid ${c};border-radius:.2in;background:var(--paper);padding:.1in .08in .12in;min-height:0;position:relative"><div style="width:.4in;height:.04in;border-radius:2px;background:${c};margin:0 auto .04in"></div><div class="ctr"><div class="lbl" style="color:${c}">${t}</div><div class="hand sm">${s}</div></div><div style="flex:1;margin-top:.06in;border-radius:.14in .14in .14in .03in;border:.6pt solid var(--gold);background:var(--blush-mist);padding:.05in .06in;display:flex;flex-direction:column;min-height:0"><div class="lines" style="flex:1;--lh:.26in"></div></div></div>`).join('')}</div>
  <div class="frow" style="gap:.2in;flex:none"><div class="field"><span class="lbl">Written at</span><span class="ln"></span></div><div class="field"><span class="lbl">Reread at</span><span class="ln"></span></div></div>
  ${renderBlock(PILLS(['Send it','Rewrite','Say it out loud instead','Delete it','Wait another day'],{label:'My decision'}))}
  ${renderBlock(L('What I need to feel from this message, whatever the reply is:',{tag:'The need',n:3}))}
</div>`, {tpl:'unsent-text', fine:'Draft three is the only one with a stamp.'}) };

EX['conflict-autopsy'] = { id:'conflict-autopsy', no:5, title:'Conflict <i>Autopsy</i>', sub:'A post-mortem done gently, with the lights on.',
  rules:'Do this once you&rsquo;ve both cooled. The goal isn&rsquo;t blame; it&rsquo;s learning what actually happened and how to do the next one differently.',
  blocks:[RAW(`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.06in;flex:none;position:relative">${['The trigger','The escalation','The peak','The repair attempt'].map((t,i)=>`<div class="box ctr" style="padding:.05in"><div style="font:italic 600 13pt var(--f-display);color:var(--lipstick)">${i+1}</div><div class="lbl" style="font-size:5.8pt">${t}</div><div class="lines n3" style="margin-top:.03in;--lh:.24in"></div></div>`).join('')}</div>`),
    CK('Contributing factors',['One of us was hungry, tired or overstimulated','Stress from work, money or family','A sensitive subject','Mixed expectations','Poor timing','Something unsaid for a while'],{two:true}),
    COL(L('What I needed, and didn&rsquo;t ask for:',{tag:'My need',n:3}),L('What I think they needed:',{tag:'Their need',n:3})),
    COL(L('What we did well:',{tag:'The save',n:3}),L('What I would do differently next time:',{tag:'The edit',n:3})),
    L('The one agreement I&rsquo;d like to propose after this:',{tag:'Next time',g:1}),
    N('hand','not a trial. a post-game review. ✎')],
  fine:'Cause of death: unspoken needs. Time of recovery: depends on the apology.' };

EX['other-perspective'] = { id:'other-perspective', no:6, title:'The Other <i>Perspective</i>', sub:'Understanding is not the same as agreeing, or excusing.',
  rules:'Write from the other person&rsquo;s point of view, as fairly as you can. Label what you <b>know</b> versus what you&rsquo;re <b>guessing</b>. This exercise isn&rsquo;t for people who have harmed or frightened you.',
  blocks:[RAW(`<div class="cols3" style="gap:.1in;flex:1;min-height:0">${['What they might have been feeling','What they might have been trying to do','What they might say about me'].map((t,i)=>`<div style="display:flex;flex-direction:column;min-height:0"><div style="text-align:center">${A.use('i-diamond','ico g')}</div><div class="box ctr" style="padding:.05in;background:var(--merlot);border-color:var(--merlot)"><span class="lbl" style="color:var(--blush);font-size:5.8pt">${t}</span></div><div class="lines" style="flex:1;margin-top:.04in"></div></div>`).join('')}</div>`),
    T(['I&rsquo;m sure of…','I&rsquo;m guessing…'],[[''],[''],['']],{cls:'tall'}),
    L('Where my version and their version overlap:',{tag:'Common ground',n:3}),
    L('Even if all of their perspective is true, what still needs to change, and what is mine to ask for?',{tag:'The remaining ask',g:1}),
    N('imp','Empathy is not endurance. You can understand why someone acted and still decline to accept it.',{label:'Reminder'})],
  fine:'Everyone is the hero of their own story. Some are unreliable narrators.' };

EX['repair-report'] = { id:'repair-report', no:7, title:'Apology <i>&amp; Repair Report</i>', sub:'After the apology: what actually changes?',
  rules:'Use after a rupture, when you either gave or received an apology. Real repair has four parts: <b>acknowledge, apologize, amend, adjust</b>.',
  blocks:[F(['Incident',2],'Date'),
    RAW(`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.06in;flex:none">${['Acknowledge','Apologize','Amend','Adjust'].map((t,i)=>`<div style="position:relative"><div class="ribbon-h" style="height:.28in;display:flex;align-items:center;justify-content:center;font:700 6.6pt var(--f-text);letter-spacing:.15em;color:var(--parchment);text-transform:uppercase">${i+1} · ${t}</div><div class="box" style="padding:.05in"><div class="lines n4" style="--lh:.26in"></div></div></div>`).join('')}</div>`),
    CK('Was the repair complete?',['The impact was named without defensiveness','The apology was specific, without &ldquo;but&rdquo;','There was an action to make amends where possible','There&rsquo;s a visible change in behavior over time','The other person had room to respond, or not']),
    COL(L('What repair looks like to me:',{tag:'My definition',n:3}),L('What I will not accept as repair:',{tag:'Not enough',n:3})),
    L('The boundary or agreement we have now, if any:',{tag:'The new terms',g:1}),
    N('imp','If apologies keep coming without behavior change, that is information. You&rsquo;re allowed to measure repair by what happens next.',{label:'Words and actions'})],
  fine:'An apology is a promissory note. Time will tell if it clears.' };

EX['avoiding'] = { id:'avoiding', no:8, title:'Conversations I&rsquo;ve <i>Been Avoiding</i>', size:'xs', sub:'The ones you rehearse in the shower.',
  rules:'List them. Name the fear. Write the first sentence. The goal isn&rsquo;t to have them all today; it&rsquo;s to stop carrying them silently.',
  blocks:[T(['With whom','The conversation','What I fear','The first sentence','By when'],6,{cls:'tall',w:['.9in','1.2in','1.1in','1.6in','.7in']}),
    L('What avoiding these conversations is costing me:',{tag:'The cost',n:3}),
    L('The conversation I&rsquo;ll have first, and who I&rsquo;ll tell I&rsquo;m having it:',{tag:'The first one',n:3}),
    RAW(`<div class="fx" style="gap:.12in;flex:1;min-height:0"><div class="sticky" style="flex:1;display:flex;flex-direction:column"><div class="lbl">My script</div><div class="lines" style="flex:1"></div></div><div class="sticky cream" style="flex:1;display:flex;flex-direction:column;transform:rotate(1.4deg)"><div class="lbl">If it goes badly, I will…</div><div class="lines" style="flex:1"></div></div></div>`),
    N('hand','you can be kind and clear at the same time. ♡')],
  fine:'The conversation you fear is usually smaller than the one you rehearse.' };

/* ============================ SECTION IX — GAME OVER? ============================ */
D.IX = {
  essayTitle:'A funeral without a body',
  essay:['Every ending has its own weather. Some come with a slammed door; most arrive as a <i>seen at 11:42</i>. Rejection is the one game piece nobody wants and everyone is eventually dealt. It hurts, not because we are fragile, but because we dared to imagine, and imagination is a bit of a firm that does not accept refunds.',
         'This section is a funeral without a body and a graduation without a diploma. Grieve what you thought you&rsquo;d have, not just what you lost. Grief for a future you never lived is still grief. And closure, it turns out, is mostly something you build yourself, with materials the other person was never going to supply.'],
  quote:'Closure is not something they give you. It is something you finish yourself.',
  edu:'Rejection, breakups and unreciprocated feelings are painful and common. These exercises are for reflection. If grief feels unmanageable, or you have thoughts of harming yourself, please contact local emergency services or a crisis line immediately. [Insert vetted regional resources before print.]',
  eduLabel:'Gentle note', review:true,
  fine:'Everything ends. Some things end beautifully.',
  closing:{ title:'The Folders, <i>Closed</i>', sub:'Press a flower. Write the final line.', intro:'You have said what needed saying. Let this page hold what remains.',
    blocks:[RAW(`<div class="ctr" style="flex:none">${A.roseLine('#671D35').replace('<svg','<svg style="width:1.2in;height:1.2in"')}</div>`),L('What I am taking with me from the end of this chapter:',{tag:'Carry',g:1}),L('What I am leaving here, with love:',{tag:'Leave',g:1}),L('The first small, kind thing I will do for myself this week:',{tag:'Begin',n:3})] }
};

EX['rejection-report'] = { id:'rejection-report', no:1, title:'Rejection <i>Report</i>', sub:'File the facts, feel the feelings, remember the rest.',
  rules:'Rejection is information about fit, not a verdict on your worth. Complete this within a week while the details are fresh; revisit in a month.',
  blocks:[F(['Incident',2],'Date'),
    L('What happened, in plain facts:',{tag:'The facts',n:3}),
    HG(['Disappointment','Embarrassment','Relief (be honest)'],{sm:true}),
    L('The story my mind is telling me about what this means:',{tag:'The story',n:3}),
    L('A more accurate, kinder reading:',{tag:'The rewrite',n:3}),
    CK('Things that are true even now',['I was brave to put myself out there','Their no creates room for a mutual yes','I can feel sad and still be okay','My worth is not a referendum on one person&rsquo;s interest'],{}),
    L('What I will do tonight, and this week, to look after myself:',{tag:'Aftercare',g:1})],
  fine:'Rejection is redirection with bad packaging.' };

EX['crush-autopsy'] = { id:'crush-autopsy', no:2, title:'Crush <i>Autopsy</i>', sub:'A precise look at what you fell for.',
  rules:'Examine what the crush was made of. How much was them, and how much was the story? You&rsquo;re not diminishing it. You&rsquo;re learning from it.',
  blocks:[F(['Subject (alias)',2],['Duration',1]),
    RAW(`<div class="frow" style="gap:.16in;flex:none;align-items:stretch"><div class="box" style="flex:1"><span class="lbl">What I actually knew about them</span><div class="lines n6"></div></div><div class="box blush" style="flex:1"><span class="lbl">What I imagined</span><div class="lines n6"></div></div></div>`),
    L('What the crush offered me, as a feeling (hope, distraction, excitement):',{tag:'Function',n:3}),
    L('What it was ultimately a clue about, in what I want or miss:',{tag:'The clue',n:3}),
    CK('Cause of death',['Unreciprocated','Timing','They weren&rsquo;t available','I got to know them and it faded','I never acted','I chose not to act'],{two:true}),
    L('The trait I&rsquo;d like to find in a real, reciprocal way:',{tag:'The keeper',g:1})],
  fine:'Cause of death: expectations. Survived by: a better playlist.' };

EX['exit-interview-2'] = { id:'exit-interview-2', no:3, title:'Relationship <i>Exit Interview</i>', sub:'A conversation with the relationship itself.',
  rules:'Ask the questions you&rsquo;d put to the relationship if it could answer, and answer each for yourself. This is for you; no one needs to respond.',
  blocks:[F(['The relationship',2],['It lasted',1]),
    T(['Question','What I imagine they&rsquo;d say','What I know to be true'],[['What did you give me?'],['What did you take from me?'],['What did you teach me?'],['What did we avoid?'],['When did it change?'],['What would you want me to know?']],{rl:true,cls:'xt',w:['1.4in','','']}),
    L('What I want to say to the relationship, as if it were a person:',{tag:'Final words',n:4}),
    L('What I forgive, what I don&rsquo;t, and what I don&rsquo;t have to decide yet:',{tag:'Forgiveness (optional)',g:1}),
    N('hand','you can close a chapter and still love the book ♡')],
  fine:'Thank you for your service. We will not be requiring a reference.' };

EX['never-said'] = { id:'never-said', no:4, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 04 · Game Over?', title:'Things I Never <i>Got to Say</i>', sub:'Write it all. Then decide where it goes.', size:'sm'})}
  ${renderBlock(N('rules','This letter is <b>not</b> for sending. Say everything: the rage, the tenderness, the tiny stuff. When you&rsquo;re finished, tear along the edge, burn it safely, bury it, or keep it.'))}
  <div class="letter" style="flex:1;min-height:0;clip-path:polygon(0 0,100% 0,100% 94%,96% 96%,92% 94%,88% 97%,84% 95%,78% 98%,72% 95%,66% 97%,60% 94%,54% 97%,48% 95%,42% 98%,36% 95%,30% 97%,24% 94%,18% 97%,12% 95%,6% 98%,0 95%);padding-bottom:.35in"><div class="hand" style="flex:none">To ______________________,</div><div class="lines" style="flex:1"></div></div>
  ${renderBlock(PILLS(['Keep it','Tear it up','Burn safely','Bury it','Read it aloud to a friend','Send it (only if it&rsquo;s safe and kind)'],{label:'Where it goes'}))}
</div>`, {tpl:'never-said', fine:'Some letters are written to be released.'}) };

EX['closure-no-convo'] = { id:'closure-no-convo', no:5, title:'Closure Without <i>a Conversation</i>', sub:'Build the ending yourself.',
  rules:'When the other person can&rsquo;t or won&rsquo;t provide closure, you can ritualize it. Work through the four steps in order.',
  blocks:[RAW(`<div class="col" style="gap:.08in;flex:1;min-height:0">${[['1 · Name what ended','What was the relationship, honestly? What was it never?'],['2 · Say what you needed','The apology, explanation or acknowledgment you wanted.'],['3 · Give it to yourself','What would you say to yourself if you were your own best friend?'],['4 · Mark it','A small ritual: a walk, a candle, a song, a deleted thread.']].map(([t,s])=>`<div class="box" style="flex:1;display:flex;flex-direction:column;min-height:0;padding:.06in .12in"><div class="fx" style="gap:.08in;align-items:baseline"><span class="h3" style="font-size:12.5pt">${t}</span><span class="fine">${s}</span></div><div class="lines" style="flex:1"></div></div>`).join('')}</div>`),
    CK('Optional boundaries to support closure',['Mute or archive their threads','Unfollow, or take a break','Return or remove belongings','Tell a friend my plan'],{two:true}),
    N('hand','closure is built, not given ♡')],
  fine:'A door can close without a slam.' };

EX['miss-vs-had'] = { id:'miss-vs-had', no:6, title:'What I Miss <i>vs. What I Had</i>', sub:'Honesty is the antidote to nostalgia.',
  rules:'Left: what you miss. Right: what you actually had. Sometimes the two are the same. Often, you miss the <i>idea</i>.',
  blocks:[RAW(`<div style="display:flex;gap:.06in;flex:1;min-height:0"><div style="flex:1;display:flex;flex-direction:column"><div class="box merlot ctr" style="padding:.05in"><span class="lbl" style="color:var(--blush)">What I miss</span></div><div style="flex:1;background:var(--paper);border:.75pt solid var(--gold);padding:.08in;display:flex"><div class="lines" style="flex:1"></div></div></div><div style="width:.28in;display:flex;align-items:center;justify-content:center;color:var(--gold)"><span style="writing-mode:vertical-rl;font:700 6pt var(--f-text);letter-spacing:.3em">VERSUS</span></div><div style="flex:1;display:flex;flex-direction:column"><div class="box ctr" style="padding:.05in;background:var(--lipstick);border-color:var(--lipstick)"><span class="lbl" style="color:var(--parchment)">What I actually had</span></div><div style="flex:1;background:var(--paper);border:.75pt solid var(--gold);padding:.08in;display:flex"><div class="lines" style="flex:1"></div></div></div></div>`),
    CK('When I miss them, I&rsquo;m usually missing…',['Them, specifically','Being known','A routine','Feeling chosen','The future I imagined','Not being alone'],{two:true}),
    L('What I can give myself that I miss from them:',{tag:'Self-supply',n:3}),
    L('What I deserve in a future version of this:',{tag:'The upgrade',g:1})],
  fine:'Nostalgia edits the footage. Make sure you watch the raw tape.' };

EX['obituary'] = { id:'obituary', no:7, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 07 · Game Over?', title:'Romantic <i>Obituary</i>', sub:'A eulogy for the future you imagined, not for a person.', size:'sm'})}
  ${renderBlock(N('imp','This is a ritual of grieving an <b>imagined future</b>: the wedding, the home, the life you pictured. No one has died. You are honoring what you hoped for before you let it go.',{label:'A note'}))}
  <div class="box dbl" style="flex:1;display:flex;flex-direction:column;gap:.07in;min-height:0;padding:.14in .2in;background:#FFFCF3;border-width:1.2pt">
    <div class="ctr" style="flex:none"><div class="cap" style="color:var(--gold)">In loving memory of</div><div class="h1 xs" style="margin-top:.03in">The Future That Never Was</div><div class="deco-rule" style="margin:.04in auto 0;width:60%">${A.use('i-rose','').replace('<svg','<svg style="width:.2in;height:.2in"')}</div></div>
    <div class="frow" style="gap:.14in;flex:none"><div class="field"><span class="lbl">Imagined</span><span class="ln"></span></div><div class="field"><span class="lbl">Released</span><span class="ln"></span></div></div>
    <div class="wr" style="flex:1"><div class="prompt" style="font-size:10.4pt">It is survived by (the hopes, plans, inside jokes):</div><div class="lines" style="flex:1"></div></div>
    <div class="wr" style="flex:1"><div class="prompt" style="font-size:10.4pt">Cause of passing:</div><div class="lines" style="flex:1"></div></div>
    <div class="wr" style="flex:1.4"><div class="prompt" style="font-size:10.4pt">The eulogy: what it taught me, what it gave me, why I loved imagining it:</div><div class="lines" style="flex:1"></div></div>
    <div class="wr" style="flex:.8"><div class="prompt" style="font-size:10.4pt">In lieu of flowers, I will:</div><div class="lines" style="flex:1"></div></div>
  </div>
</div>`, {tpl:'obituary', fine:'Rest in power. The sequel is in development.'}), review:true };

EX['returning'] = { id:'returning', no:8, title:'Returning <i>to Myself</i>', sub:'A homecoming checklist for the person who stayed.',
  rules:'In a relationship we often lend parts of ourselves. List what you put down, and when you&rsquo;re ready, pick it up again.',
  blocks:[T(['What I put down','Why','How I&rsquo;ll pick it back up'],[[''],[''],[''],[''],['']],{cls:'tall',w:['1.7in','1.5in','']}),
    CK('Reclaim',['My friendships','My routines and my body','My creative time','My own taste and opinions','My own money habits','My own sleep','My own sense of humor','My own name for myself'],{two:true}),
    L('Who I was before them, and who I am now:',{tag:'Before / after',n:4}),
    L('A promise I&rsquo;m making to myself about the next time I love:',{tag:'The vow',g:1}),
    N('hand','you never lost yourself. you just lent her out. ♡')],
  fine:'Welcome home. Unpack slowly.' };

EX['permission'] = { id:'permission', no:9, render:(n)=>chrome(n, `<div class="pg" style="gap:.14in">
  ${head({kicker:'Exercise 09 · Game Over?', title:'Permission to <i>Begin Again</i>', sub:'Your official, hand-signed authorization.', size:'sm'})}
  <div style="flex:1;position:relative;border:2.5pt double var(--gold);background:#FFFCF3;padding:.28in .28in .2in;display:flex;flex-direction:column;gap:.1in;min-height:0">
    <div class="ctr"><div class="cap" style="color:var(--gold)">For the Hopeful Romantics · Department of Fresh Starts</div><div class="h1 xs" style="margin-top:.04in;font-size:23pt">Certificate of <i>Permission</i></div><div class="deco-rule" style="margin:.05in auto 0;width:60%">${A.use('i-heart','')}</div></div>
    <div class="body ctr" style="font-style:italic">This certifies that</div><div style="border-bottom:.8pt solid var(--ink);height:.34in;margin:0 .6in"></div>
    <div class="body ctr" style="font-style:italic">is hereby granted full permission to:</div>
    <div class="col" style="gap:.08in;padding:0 .2in">${['Feel everything that was felt, and then, in its own time, a little less','Be hopeful again, on purpose','Date, or not date, at a pace that feels like mine','Want what I want, without apologizing','Leave quickly when something is wrong, and slowly when something is right',''].map(t=>`<div class="fx" style="gap:.08in;align-items:flex-end">${cb('hrt').replace('class="cb hrt"','class="cb hrt"').replace('<span class="cb hrt"></span>',`<span class="cb hrt">${A.use('i-heart','')}</span>`)}<span class="body sm" style="flex:1;${t?'':'border-bottom:.6pt solid var(--gold);height:.24in'}">${t}</span></div>`).join('')}</div>
    <div class="frow" style="align-items:flex-end;margin-top:auto;gap:.2in"><div><div class="sigline"></div><div class="sigcap">Signature</div></div><div style="flex:.55"><div class="sigline"></div><div class="sigcap">Date</div></div><div style="flex:none;width:.85in">${A.waxSeal('FTHR').replace('<svg','<svg width="78" height="78"')}</div></div>
  </div>
</div>`, {tpl:'permission', fine:'Valid in every season, no expiration. Void if you doubt it.'}) };

module.exports = { EX, D };
