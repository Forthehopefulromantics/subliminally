const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};

/* ============================ SECTION X — THE ENDGAME ============================ */
D.X = {
  essayTitle:'The movie ends at the proposal',
  essay:['The movies end at the proposal because the rest isn&rsquo;t cinematic: it&rsquo;s calendars, whose turn it is to call the plumber, how we apologize at 11 p.m., what we do with a Saturday when the novelty has worn off and the love hasn&rsquo;t. The Endgame isn&rsquo;t the end. It&rsquo;s the point at which two people agree to keep choosing each other on purpose, on ordinary days.',
         'So this section is practical and a little ceremonial: the readiness, the exclusivity conversation, the hundred questions, the agreements, the plan for when you fight, and a ritual for continuing to court each other long after you&rsquo;ve &ldquo;won.&rdquo; Ask before you commit. Then keep asking.'],
  quote:'Commitment is the decision to keep choosing, out loud, on ordinary days.',
  edu:'Use the 100 Questions over weeks, not in one night, and answer them honestly rather than strategically. Disagreement is information, not doom. Some topics (children, finances, faith, family) are best revisited over time, and with a counselor or mediator if it gets hard. The agreements here are conversation tools, not legal documents.',
  eduLabel:'How to use this section', review:true,
  fine:'Happily ever after is a verb.'
};

EX['commit-ready'] = { id:'commit-ready', no:1, title:'Commitment <i>Readiness</i>', sub:'Check your own foundation before you build a joint one.',
  rules:'Answer for <b>yourself</b>, not for the relationship. Tick what&rsquo;s honestly true. Unticked boxes are conversations, not failures.',
  blocks:[CK('Self',['I know what I want, and I can say it plainly','I can be alone without panic','I have friends, interests and a life of my own','I&rsquo;ve taken responsibility for my patterns, and I&rsquo;m still working on them'],{}),
    CK('Them (observed behavior)',['Their words and actions match over time','I feel safe being myself with them','They respect my no','They can apologize and change','We handle conflict with respect'],{}),
    CK('Us',['We&rsquo;ve talked about the big things: children, money, faith, family','We want similar kinds of commitment','We enjoy each other on ordinary days','We can repair after a rupture']),
    HG([['My honest readiness today'],['My confidence in how we communicate'],['My willingness to keep choosing']],{}),
    L('What I still need to learn or see before I say yes to more:',{tag:'The gaps',n:3}),
    L('What I&rsquo;m excited about, uncomplicated:',{tag:'The yes',g:1}),
    N('hand','commitment is not a rescue. it’s a choice made from solid ground ♡')],
  fine:'Ready is a feeling that you can verify with behavior.' };

EX['exclusivity'] = { id:'exclusivity', no:2, title:'The Exclusivity <i>Conversation</i>', sub:'A script, a rehearsal, and a plan for any answer.',
  rules:'Use this to prepare, not to perform. The best version of this talk is clear, kind and unscripted. The worksheet gets you there.',
  blocks:[L('What I want, in one honest sentence (&ldquo;I&rsquo;d like us to be exclusive&rdquo; or &ldquo;I&rsquo;m not ready, and here&rsquo;s where I am&rdquo;):',{tag:'My ask',n:2}),
    T(['Define it together','My answer','Their answer'],[['What does &ldquo;exclusive&rdquo; mean to each of us?'],['When does it start?'],['What about socials and friendships?'],['How do we handle attraction or temptation?'],['How do we talk if that changes?']],{cls:'tall',w:['2.2in','','']}),
    COL(L('If they say yes, I will:',{tag:'Yes',n:3}),L('If they say no or not yet, I will:',{tag:'Not yet',n:3})),
    L('The first sentence I&rsquo;ll say to open the conversation:',{tag:'Opener',n:2}),
    L('How I&rsquo;ll look after myself afterward, whatever happens:',{tag:'Aftercare',g:1})],
  fine:'Clear is kind. Vague is expensive.' };

const Q = [
 ['Finances','$',['How did your family talk about money when you were growing up?','Are you a saver, a spender, an investor or an avoider?','What does financial security mean to you?','How do you feel about debt, and how much do you carry?','Would we combine accounts, keep them separate, or blend?','How should we handle a big, unexpected expense?','How would we feel if one of us earned much more?','What money habit of mine would be hardest for you to live with?','What are our financial goals for the next five years?','How do you feel about lending money to family or friends?']],
 ['Family','♡',['What did your family teach you about love, for better or worse?','How close do you want to be with each other&rsquo;s families?','How much time with family feels right to you?','Which family traditions would we keep, drop or reinvent?','How involved should in-laws be in our decisions?','What boundaries do you need with your own family?','How would we care for aging parents if we needed to?','How do you feel about my closest friends and family?','What family pattern do you refuse to repeat?','Where would we spend holidays, and how do we decide?']],
 ['Children','✿',['Do you want children? What is the honest answer today?','How many, and when does the timeline matter?','Are you open to adoption, fostering or other paths?','What would we do if having children isn&rsquo;t possible?','How would we share caregiving and career sacrifices?','What kind of parent do you hope to be?','How do you feel about discipline and boundaries with kids?','What would you change about how you were raised?','How would we handle disagreeing about parenting?','If children aren&rsquo;t in the plan, what makes our life full?']],
 ['Intimacy','✦',['What makes you feel most desired and most safe?','How do you like to be touched, held and approached?','How often does physical intimacy feel right for you?','How can I make it easy for you to say no?','What fantasies or boundaries do you want to talk about?','How do we talk about sexual health and protection?','What helps you feel emotionally close, outside of sex?','How would we handle mismatched desire?','What do you need after a hard day to feel close?','What does romance look like for you in year ten?']],
 ['Spirituality','☾',['What do you believe about meaning, faith or something larger?','How was religion or spirituality part of your upbringing?','How important is it that we share beliefs?','How would we approach faith or values with children?','What practices (prayer, nature, ritual) keep you grounded?','How do you feel about my beliefs, or lack of them?','What would you never compromise on, spiritually?','How do we respect each other&rsquo;s differences?','What gives you hope?','What does a good life mean to you?']],
 ['Communication','✉',['How do you like to be told something difficult?','What does it feel like when you aren&rsquo;t being heard?','How much talking, texting or checking in feels right?','Do you process emotions out loud or in silence?','What tone or phrase shuts you down?','How do we share bad news with each other?','How do we ask for what we need directly?','How would we handle privacy, phones and social media?','How do we celebrate each other&rsquo;s wins?','What do you wish you were better at saying?']],
 ['Conflict','⚖',['What did conflict look like in your family?','When we argue, what do you need first: space, talk or touch?','What is off-limits during a fight?','How long is too long before we repair?','How do you apologize, and how do you like to be apologized to?','How will we recognize when a fight is going badly?','What will we do if we can&rsquo;t resolve something?','Would you be open to counseling if we needed it?','What triggers me that I should tell you about?','How will we make sure we both feel safe disagreeing?']],
 ['Lifestyle','☀',['What does an ideal weekday look like for you?','Are you an early bird, night owl, homebody or adventurer?','Where do you want to live, and how flexible is that?','How do you feel about alcohol, substances and risk?','How do you want to spend our free time?','How do you feel about pets, travel and hosting?','How tidy, or chaotic, is &ldquo;home&rdquo; for you?','What role do friends and hobbies play in your life?','How do you take care of your health?','How much time alone do you need?']],
 ['Ambition','▲',['What are you building, and how can I support it?','How do you define success?','How would we handle a job offer in another city?','How much does career matter relative to relationships?','What are you afraid of failing at?','How would we divide work, home and rest?','What dream have you postponed?','How would we handle a career pivot or a layoff?','What do you want to learn in the next five years?','How do you feel about my ambitions?']],
 ['Commitment','∞',['What does commitment mean to you, in practice?','What does exclusivity look like for you?','What would make you feel secure with me?','What scares you about committing?','How do you view marriage, and what does it signify?','How would we handle temptation or attraction to others?','What does fidelity mean to us?','How do we keep choosing each other on ordinary days?','What is a dealbreaker for you in commitment?','What would you promise me today, and what would you ask for?']]
];
EX.Q = Q;
const qPage = (cats,pageNo,idxStart,total) => (n)=>chrome(n, `<div class="pg" style="gap:.04in">
  <div class="fx" style="justify-content:space-between;align-items:flex-end;flex:none"><div><div class="kicker" style="margin-bottom:.03in">100 Questions Before Commitment · ${pageNo} of 4</div><div class="h1 xs" style="font-size:17pt">Ask. <i>Listen.</i> Ask again.</div></div><div class="legend3"><span style="text-align:center">${cb('o')}<br>aligned</span><span style="text-align:center">${cb('o')}<br>let&rsquo;s talk</span><span style="text-align:center">${cb('o')}<br>needs time</span></div></div>
  ${cats.map(([name,sym,qs],ci)=>{ const base = Q.findIndex(c=>c[0]===name)*10; return `<div class="qcat"><span class="tt">${name}</span><span class="k">${sym} &nbsp; ${base+1}–${base+10}</span></div><div class="qlist">${qs.map((q,i)=>`<div class="qrow"><span class="n">${base+i+1}</span><span class="q">${q}</span><span class="t3">${cb('o')}${cb('o')}${cb('o')}</span></div>`).join('')}</div>`; }).join('')}
  ${cats.length===2?`<div class="wr grow" style="margin-top:.1in"><div class="prompt"><b>Conversation notes</b>What surprised me, what we agreed, what we&rsquo;ll revisit:</div><div class="lines"></div></div>`:''}
</div>`, {tpl:'questions-'+pageNo, fine:'Hold the answers lightly. Hold the person gently.'});
EX['hundred-q'] = { id:'hundred-q', no:3, pages:[{render:qPage(Q.slice(0,3),1)},{render:qPage(Q.slice(3,6),2)},{render:qPage(Q.slice(6,8),3)},{render:qPage(Q.slice(8,10),4)}] };

EX['rel-agreement'] = { id:'rel-agreement', no:4, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  <div class="ctr" style="flex:none"><div class="cap" style="color:var(--gold)">Exercise 04 · The Endgame</div><div class="h1 sm" style="margin-top:.04in">Relationship <i>Agreement</i></div><div class="sub" style="margin-top:.02in">A living document, not a legal one. Revisit it often.</div><div class="deco-rule" style="margin:.06in auto 0;width:75%">${A.use('i-heart','')}</div></div>
  <div class="frow" style="gap:.2in;flex:none">${renderBlock(F('Between'))}${renderBlock(F('And'))}</div>
  <div class="col" style="gap:.07in;flex:1;min-height:0">${[
   ['We agree to be honest','even when it&rsquo;s uncomfortable, and to say what we need early.'],
   ['We agree on what &ldquo;exclusive&rdquo; means','and to renegotiate out loud, never in secret.'],
   ['We agree to fight fair','using our Conflict Resolution Plan, and to repair quickly.'],
   ['We agree to protect each other&rsquo;s individuality','friends, interests, privacy and time alone.'],
   ['We agree to share the load','of household, emotional and financial work, as fairly as we can.'],
   ['We agree to keep dating each other','with intention, curiosity and play.'],
   ['We agree to ask for help','from friends, counselors or mediators, when we need it.'],
   ['We agree to review this agreement','every ______ months, and amend it as we grow.']].map((c,i)=>`<div class="clause" style="grid-template-columns:.3in 1fr"><div class="no" style="font-size:15pt">${i+1}</div><div><div class="t">${c[0]}</div><div class="d" style="font-size:10pt">${c[1]}</div><div class="lines n1" style="--lh:.24in"></div></div></div>`).join('')}</div>
  <div class="wr" style="flex:none"><div class="prompt"><b>Our own clause</b></div><div class="lines n2"></div></div>
  <div style="position:relative;flex:none"><div class="ribbon-h" style="position:absolute;left:-.4in;right:-.4in;top:-.1in;height:.1in"></div><div class="frow" style="align-items:flex-end;gap:.2in;padding-top:.12in"><div><div class="sigline"></div><div class="sigcap">Signature</div></div><div style="flex:.5"><div class="sigline"></div><div class="sigcap">Date</div></div><div><div class="sigline"></div><div class="sigcap">Signature</div></div><div style="flex:none;width:.7in">${A.waxSeal('FTHR').replace('<svg','<svg width="64" height="64"')}</div></div></div>
</div>`, {tpl:'rel-agreement', fine:'Vows are just agreements with better lighting.'}) };

EX['conflict-plan'] = { id:'conflict-plan', no:5, title:'Conflict Resolution <i>Plan</i>', size:'xs', sub:'Our terms of engagement, agreed on a calm day.',
  rules:'Fill this out together when you&rsquo;re <b>not</b> fighting. Keep a copy somewhere visible. Edit it after real arguments.',
  blocks:[F(['Our pause word',2],['Longest pause',1.2]),
    CK('Our fair-fighting rules',['No name-calling, threats or insults','No bringing up unrelated old grievances','No stonewalling: if we pause, we say when we&rsquo;ll return','No leaving without saying when we&rsquo;ll be back','No fighting about sensitive topics when exhausted or hungry','No involving others to take sides',{t:'our own:'}]),
    RAW(`<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:.05in;flex:none">${['Pause','Name it','Listen','Own it','Repair','Review'].map((t,i)=>`<div class="ctr box" style="padding:.04in .02in"><div style="font:italic 600 13pt var(--f-display);color:var(--lipstick)">${i+1}</div><div class="lbl" style="font-size:5.8pt">${t}</div></div>`).join('')}</div>`),
    COL(L('What I need during conflict:',{tag:'Me',n:3}),L('What they need during conflict:',{tag:'Them',n:3})),
    L('Our repair rituals (a hug, a walk, a phrase that resets us):',{tag:'Repair',n:3}),
    N('imp','If either of us feels unsafe, we stop. We do not &ldquo;work it out&rdquo; alone, and we seek outside support. Abuse is never a conflict-resolution problem.',{label:'Safety clause'}),
    L('When we get stuck, we will:',{tag:'The backup plan',g:1})],
  fine:'Fight the problem, not the person.', review:true };

EX['goals'] = { id:'goals', no:6, title:'Individual <i>&amp; Shared Goals</i>', sub:'Three columns, one life.',
  rules:'Fill in your own, then theirs (or have them fill it in), then the shared column together. Differences are good data.',
  blocks:[T(['Area','Mine','Theirs','Ours'],[['Home'],['Money'],['Work &amp; purpose'],['Health'],['Adventure'],['Growth &amp; learning'],['Family &amp; friends']],{rl:true,cls:'xt',w:['1.05in','','','']}),
    RAW(`<div class="pills" style="flex:none"><span class="lbl" style="padding-top:.04in;margin-right:.04in">Timeframe</span>${['This year','5 years','10 years','Someday'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>`),
    L('Where our goals could pull us apart, and how we&rsquo;ll talk about it:',{tag:'Tension',n:3}),
    L('How I&rsquo;ll support one of their individual goals this month:',{tag:'Support',n:2}),
    L('A goal that belongs to us and nobody else:',{tag:'Ours',g:1})],
  fine:'Two dreamers, one calendar.' };

EX['checkin'] = { id:'checkin', no:'7–8', render:(n)=>chrome(n, `<div class="pg" style="gap:.09in">
  ${head({kicker:'Exercises 07–08 · The Endgame', title:'Relationship <i>Check-In</i>', sub:'Monthly. Short. Honest. With snacks.', size:'sm'})}
  <div class="frow" style="gap:.12in;flex:none">${['Month','Year','With'].map(l=>`<div class="field"><span class="lbl">${l}</span><span class="ln"></span></div>`).join('')}</div>
  <div class="cols2" style="gap:.2in;flex:none"><div>${renderBlock(HG(['How connected do I feel?','How heard do I feel?','How playful are we?'],{sm:true}))}</div><div class="cols2" style="gap:.08in"><div class="wr"><div class="prompt" style="font-size:10pt">I appreciate…</div><div class="lines n3"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">I need…</div><div class="lines n3"></div></div></div></div>
  <div class="cols2" style="gap:.2in;flex:none"><div class="wr"><div class="prompt" style="font-size:10pt">One thing to change or try</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">Something we&rsquo;re doing well</div><div class="lines n2"></div></div></div>
  <div class="deco-rule">${A.use('i-star','')}</div>
  ${head({kicker:'Exercise 08 · The Endgame', title:'Continuing to <i>Date Each Other</i>', size:'xs'})}
  ${renderBlock(T(['Date night','The plan','Planned by','Done'],4,{cls:'',w:['.7in','','.9in','.4in']}))}
  <div class="pills" style="flex:none">${['A walk with no phones','Cook something new','Return to our first-date spot','A tiny trip','Something neither of us has tried','Write each other a note'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>
  <div class="closing" style="flex:1;display:flex;flex-direction:column;min-height:0"><span class="lbl">Closing reflection · The Endgame</span><div class="prompt" style="margin:.03in 0">What I now understand about sustainable love that I didn&rsquo;t when I began this book:</div><div class="lines" style="flex:1"></div></div>
</div>`, {tpl:'checkin', fine:'Courtship is not a phase. It&rsquo;s a practice.'}) };

/* ============================ EPILOGUE ============================ */
D.E = {
  essayTitle:'The only way a book of letters can end',
  essay:['A book of letters ends the only way it can: by addressing someone. You&rsquo;ve written to your past self, your exes, your future partner, your own reflection, and, if you were honest, a few people you&rsquo;ve never met. That&rsquo;s what hopeful romantics do. We leave the porch light on, and then we write to whoever might be walking by.',
         'The final pages are yours: letters to seal, promises to keep, and a few blank pages for stories that haven&rsquo;t happened yet. Nothing here is a conclusion. Think of it as a very elegant pause.'],
  quote:'Hope, in the end, is just love that hasn&rsquo;t met its audience yet.',
  edu:'Write these letters in order, if you can. Fold them, seal them, or leave them open. Revisit them on a birthday, after a breakup, or the night before a first date. If a page feels too tender, skip it and return when you&rsquo;re ready.',
  eduLabel:'How to use these letters',
  fine:'The end is just the beginning with better stationery.'
};
const letter = (kicker,title,greet,hints,seal=true,sub='') => (n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker, title, sub, size:'sm'})}
  <div class="letter" style="flex:1;min-height:0;padding:.2in .26in">
    <div class="fx" style="justify-content:space-between;flex:none"><span class="hand">${greet}</span><span class="hand sm" style="color:var(--gold)">date: ______________</span></div>
    <div class="lines" style="flex:1;margin-top:.02in"></div>
    <div class="fx" style="justify-content:space-between;align-items:flex-end;flex:none"><span class="hand">${hints.sign||'Always,'} ____________________</span>${seal?`<span style="width:.7in">${A.waxSeal('FTHR').replace('<svg','<svg width="60" height="60"')}</span>`:''}</div>
  </div>
  <div class="note-hand" style="flex:none">${hints.note}</div>
</div>`, {tpl:'letter', fine:hints.fine});
EX['letter-past'] = { id:'letter-past', no:1, render:letter('Exercise 01 · Epilogue','Letter to <i>Who I Was</i>','Dear me, then,',{note:'say what you wish someone had told her, him or them. forgive generously. thank them for surviving ♡',fine:'You did the best you could with what you knew.'}) };
EX['letter-becoming'] = { id:'letter-becoming', no:2, render:letter('Exercise 02 · Epilogue','Letter to <i>Who I Am Becoming</i>','Dear me, soon,',{note:'tell her, him or them what you&rsquo;re hoping for, and what you promise not to forget ♡',fine:'Write to who you’re becoming as if they can already hear you.'}) };
EX['letter-future-2'] = { id:'letter-future-2', no:3, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 03 · Epilogue', title:'Letter to My <i>Future Lover</i>', sub:'The second letter. You are not the same person who wrote the first.', size:'sm'})}
  <div class="frow" style="gap:.14in;align-items:center;flex:none"><div style="flex:none;width:1.9in">${A.envelope().replace('<svg','<svg style="width:1.9in;height:1.27in"')}</div><div class="col" style="gap:.04in;flex:1"><div class="fx" style="gap:.08in;align-items:center"><span class="hand sm">Read the first letter on page 73 before writing.</span></div>${renderBlock(CK('Then ask',['What has stayed the same?','What have I learned to want, or not want?','What would I now promise differently?'],{}))}</div></div>
  <div class="letter" style="flex:1;min-height:0;padding:.18in .24in"><div class="fx" style="justify-content:space-between;flex:none"><span class="hand">Dear ______________,</span><span class="hand sm" style="color:var(--gold)">date: ____________</span></div><div class="lines" style="flex:1;margin-top:.02in"></div><div class="fx" style="justify-content:flex-end;flex:none"><span class="hand">Yours, ____________</span></div></div>
</div>`, {tpl:'letter-2', fine:'Seal this one. Open it when you meet.'}) };
EX['taught-me'] = { id:'taught-me', no:4, title:'What This Journal <i>Taught Me</i>', size:'xs', sub:'Take inventory. Bring the receipts.',
  rules:'Flip back through the book before you answer. You&rsquo;ll be surprised what&rsquo;s already in your handwriting.',
  blocks:[T(['When I started, I believed…','Now I believe…'],[[''],[''],['']],{cls:'xt',w:['3in','']}),
    RAW(`<div class="col" style="gap:.07in;flex:none"><div class="lbl">The five lessons I&rsquo;m carrying</div>${[1,2,3,4,5].map(i=>`<div class="fx" style="gap:.1in;align-items:flex-end"><span style="font:italic 600 14pt var(--f-display);color:var(--lipstick);width:.2in">${i}</span><span style="flex:1;border-bottom:.6pt solid var(--gold);height:.28in"></span></div>`).join('')}</div>`),
    COL(L('The page I will return to most:',{tag:'Dog-ear',n:2}),L('The exercise that surprised me:',{tag:'Plot twist',n:2})),
    L('What I&rsquo;m proudest of, in my own words:',{tag:'Proud',g:1}),
    ],
  fine:'You were the project all along. You were also the architect.' };
EX['promises'] = { id:'promises', no:5, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 05 · Epilogue', title:'My Promises <i>Moving Forward</i>', sub:'Written in ink. Revisit on your birthday.', size:'sm'})}
  <div class="col" style="gap:.08in;flex:1;min-height:0">${[['To myself',''],['To the people I date',''],['To the person I may one day love',''],['To my friends and family',''],['About my standards',''],['About my accountability','']].map(([t],i)=>`<div class="box" style="flex:1;display:grid;grid-template-columns:.55in 1fr;gap:.1in;min-height:0;padding:.06in .1in;position:relative;border-left:.12in solid var(--lipstick)"><div style="font:italic 600 18pt/1 var(--f-display);color:var(--lipstick);align-self:center">${i+1}</div><div class="col" style="gap:.01in;min-height:0"><div class="lbl">${t}</div><div class="lines" style="flex:1;--lh:.28in"></div></div></div>`).join('')}</div>
  <div class="frow" style="align-items:flex-end;flex:none;gap:.2in"><div><div class="sigline"></div><div class="sigcap">Signed</div></div><div style="flex:.5"><div class="sigline"></div><div class="sigcap">Date</div></div><div style="flex:none;width:.7in">${A.waxSeal('FTHR').replace('<svg','<svg width="64" height="64"')}</div></div>
</div>`, {tpl:'promises', fine:'A promise to yourself is the one you can always renew.'}) };
EX['unwritten'] = { id:'unwritten', no:6, render:(n)=>chrome(n, `<div class="pg" style="gap:.12in;align-items:stretch">
  <div class="ctr" style="flex:none"><div class="cap" style="color:var(--gold)">Exercise 06 · Epilogue</div><div class="h1 sm" style="margin-top:.04in">Unwritten <i>Love Stories</i></div><div class="sub" style="margin-top:.02in">Blank parchment. Begin wherever you like.</div><div class="deco-rule" style="margin:.08in auto 0;width:60%">${A.use('i-heart','')}</div></div>
  <div class="note-hand ctr" style="flex:none">the love story you haven&rsquo;t written yet starts here ✦</div>
  <div style="flex:1;border:.75pt solid var(--gold);background:var(--paper);padding:.2in;min-height:0;display:flex;position:relative"><div class="lines" style="flex:1"></div></div>
  <div class="frow" style="gap:.18in;align-items:center;flex:none"><div class="qr">QR<br>PLACEHOLDER<br>FTHR</div><div class="fine" style="flex:1">Share your story, your growth, or your Bingo with the FTHR community. [Link URL to be added before print.]<br>The Dating Game · For the Hopeful Romantics · Thank you for playing, and for hoping on purpose.</div><div style="flex:none">${A.waxSeal('FTHR').replace('<svg','<svg width="58" height="58"')}</div></div>
</div>`, {tpl:'unwritten', fine:'The End… of the beginning.', cls:''}) };

module.exports = { EX, D };
