const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};
const card = (suit, idx, title, body, black=false) => `<div class="card ${black?'black':''}" style="padding:.14in .2in .12in .28in;min-height:1.32in">
  <div class="corner tl">${idx}${A.use('i-'+suit,'')}</div><div class="corner br">${idx}${A.use('i-'+suit,'')}</div>
  <div class="lbl" style="color:var(--lipstick)">${title}</div><div class="body sm" style="margin-top:.04in;font-size:10.4pt">${body}</div></div>`;

/* ============================ PROLOGUE ============================ */
D.P = { dq:'Hope is not naïveté. It is deciding to keep the door unlocked and still knowing who is allowed in.' };

EX['prologue-open'] = { id:'prologue-open', no:0, title:'Before You Play', render:(n)=>chrome(n, `<div class="pg" style="gap:.15in">
  <div style="text-align:center;flex:none;padding-top:.04in">
    <div class="cap" style="color:var(--gold)">For the Hopeful Romantics presents</div>
    <div style="font:italic 400 15pt/1 var(--f-display);color:var(--lipstick);margin-top:.1in">the</div>
    <div class="h1" style="font-size:41pt;letter-spacing:.01em;margin-top:-.03in">Dating <i>Game</i></div>
    <div class="sub" style="font-size:12.5pt;margin-top:.06in">A Hopeful Romantic&rsquo;s Guide to Unf*cking Your Love Life</div>
    <div class="deco-rule" style="margin:.12in auto 0;width:70%">${A.use('i-heart','')}</div>
  </div>
  <div class="col" style="gap:.07in"><div class="h3">Before you play</div><div class="body lead">
  <p>Every game worth playing begins with a rulebook nobody reads and a rule everybody argues about. Love is the only game we are handed mid-play: no instructions, no practice rounds, a board that rearranges itself the moment we blink. So we invent rules at 2 a.m. in our Notes apps. <i>He replied in under an hour, so he&rsquo;s interested. Never double-text. Don&rsquo;t be the first to say it.</i> We call this strategy. Mostly it is fear with good penmanship.</p>
  <p>This journal is a different kind of rulebook. You will not learn how to win a person. You will learn how to play honestly: to see yourself clearly, to want specifically, to leave gracefully, and to stay hopeful on purpose. Bring a pen, a little curiosity, and the part of you that still believes in the plot.</p></div></div>
  <div class="op-q"><div class="quote" style="font-size:14pt">&ldquo;${D.P.dq}&rdquo;<small>— FTHR</small></div></div>
  <div class="cols2 top" style="gap:.2in;flex:none">
    <div class="col" style="gap:.06in"><div class="lbl">How to read this book</div>
      <div class="fx" style="gap:.08in;align-items:center">${A.use('i-heart','ico')}<span class="body sm">Hearts rate <b>your experience</b>, never a person&rsquo;s worth.</span></div>
      <div class="fx" style="gap:.08in;align-items:center">${A.use('i-flag','ico m')}<span class="body sm">Flags describe <b>behavior you observed</b>, not who someone &ldquo;is.&rdquo;</span></div>
      <div class="fx" style="gap:.08in;align-items:center">${A.use('i-scale','ico g')}<span class="body sm">Every verdict on them gets a matching question for <b>you</b>.</span></div>
      <div class="fx" style="gap:.08in;align-items:center">${A.use('i-key','ico g')}<span class="body sm">Boundaries are for <b>you</b> to keep. Never to control another person.</span></div></div>
    <div class="col" style="gap:.07in;align-items:flex-start"><div class="lbl">Scan to unlock the playlist</div><div class="fx" style="gap:.1in;align-items:center"><div class="qr">QR<br>PLACEHOLDER<br>FTHR</div><span class="fine" style="max-width:1.2in">[Link to FTHR companion playlist + printable extras — URL to be added before print.]</span></div></div>
  </div>
  <div class="fine" style="border-top:.5pt solid var(--gold);padding-top:.06in" data-review="1">The Dating Game is a reflective tool, not therapy, medical advice or a diagnosis, and it can&rsquo;t tell you who someone is. If someone is hurting or controlling you, or you are in danger, contact local emergency services or a trusted support line. [Insert verified regional resources before print.] © For the Hopeful Romantics. All rights reserved.</div>
</div>`, {tpl:'prologue-open', fine:'Fine print: no one has ever been “won.” Only chosen, and choosing back.'}) };

EX['player-profile'] = { id:'player-profile', no:1, title:'Player <i>Profile</i> &amp; Current Status', render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
  ${head({kicker:'Exercise 01–02 · Prologue', title:'Player <i>Profile</i>', sub:'Every game starts with a character sheet. Fill yours in honestly; no one is scoring.', size:'sm'})}
  <div class="frow" style="gap:.18in;flex:none">
    <div style="flex:1;display:flex;flex-direction:column;gap:.04in">
      ${F('Player name or alias')}${F('Birthday')}${F('City')}${F('Pronouns (optional)')}
      <div class="field" style="align-items:flex-start;padding-top:.04in"><span class="lbl" style="padding-top:.06in">I date</span><span class="pills" style="flex:1">${['men','women','non-binary people','people of all genders','still finding out'].map(x=>`<span class="pill">${x}</span>`).join('')}</span></div></div>
    <div class="polaroid" style="width:1.38in;height:1.7in;transform:rotate(2.5deg);flex:none"><div class="ph">Player photo<br>or sketch</div><div class="cap2"></div><div class="tape" style="top:-.1in;left:.3in"></div></div>
  </div>
  <div class="cols2" style="flex:none;gap:.18in">${[['Signature romantic move','what I do when I really like someone'],['Signature romantic mistake','be gentle; we are collecting data'],['Three words for my last chapter',''],['Three words I want for the next','']].map(([a,b])=>`<div class="wr"><div class="prompt" style="font-size:10.5pt">${a}${b?`<span class="hand" style="font-size:9.5pt">${b}</span>`:''}</div><div class="lines n2"></div></div>`).join('')}</div>
  <div class="deco-rule">${A.use('i-star','')}</div>
  ${head({kicker:'Exercise 02 · Prologue', title:'Current <i>Romantic Status</i>', size:'xs'})}
  <div class="pills" style="flex:none">${['Single & curious','Dating casually','Dating intentionally','Situationship (it&rsquo;s complicated)','In a relationship','Just out of one','Healing on purpose','Taking a season off','Other'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>
  <div class="cols2" style="flex:none;gap:.2in">${SL('Emotional availability today','closed for renovation','wide open').t?renderBlock(SL('Emotional availability today','closed','open')):''}${renderBlock(SL('Energy for dating right now','depleted','buzzing'))}</div>
  <div class="wr grow"><div class="prompt"><b>Status report</b>Where am I, honestly, in one sentence? And what do I want it to be by the last page?</div><div class="lines"></div></div>
</div>`, {tpl:'player-profile', fine:'Status is a snapshot, not a sentence.'}) };

EX['rules-of-game'] = { id:'rules-of-game', no:3, title:'Rules of the Game', render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
  ${head({kicker:'Exercise 03 · Prologue', title:'Rules of the <i>Game</i>', sub:'Two to play: you, and the person you are becoming. Instructions enclosed.', size:'sm'})}
  <div class="cols2" style="flex:none;gap:.12in">
    ${card('heart','1','Be honest on the page','Nobody is grading. The only person you can fool here is the one who needs the truth most.')}
    ${card('spade','2','Observe, then interpret','Write what happened. Then, separately, write the story you made up about it. They are different documents.',true)}
    ${card('diamond','3','Same lens, both ways','Whatever you evaluate in someone else, you are invited to evaluate in yourself. Equal-opportunity honesty.')}
    ${card('club','4','Standards, not weapons','Hold high standards. Do not use them to punish, to keep score, or to avoid being known.',true)}
  </div>
  <div class="box dbl" style="flex:none;padding:.08in .14in"><div class="lbl">How to win</div><div class="body sm" style="margin-top:.03in">You do not win a person. You win <b>clarity</b>, <b>self-respect</b> and the chance to be chosen by someone who knows exactly who they&rsquo;re choosing. Penalties: none. Do-overs: unlimited.</div></div>
  <div class="wr" style="flex:none"><div class="prompt"><b>House rules</b>Three rules I am adding for myself<span class="hand">(be specific: &ldquo;I&rsquo;ll say what I want before the second date&rdquo;)</span></div><div class="lines n3"></div></div>
  <div class="deco-rule">${A.use('i-star','')}</div>
  ${head({kicker:'Exercise 04 · Prologue', title:'What Brought <i>Me Here?</i>', size:'xs'})}
  <div class="wr grow"><div class="prompt"><b>The moment</b>What happened, or didn&rsquo;t, that made me pick up this journal?</div><div class="lines"></div></div>
  <div class="wr grow"><div class="prompt"><b>The wish</b>If this book works, what is different in a year? <span class="hand">dream specifically</span></div><div class="lines"></div></div>
  <div class="wr" style="flex:none"><div class="prompt"><b>The fear</b>The thing I hope this journal doesn&rsquo;t make me admit:</div><div class="lines n2"></div></div>
</div>`, {tpl:'rules-of-game', fine:'No dice were harmed in the making of these rules.'}) };

EX['contract-self'] = { id:'contract-self', no:5, title:'Contract With Myself', render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
  <div style="text-align:center;flex:none"><div class="cap" style="color:var(--gold)">Exercise 05 · Prologue</div>
  <div class="h1 sm" style="margin-top:.05in">Contract With <i>Myself</i></div><div class="deco-rule" style="margin:.08in auto 0;width:80%">${A.use('i-heart','')}</div></div>
  <div class="body sm" style="text-align:center;font-style:italic">I, <span style="display:inline-block;width:2.2in;border-bottom:.7pt solid var(--ink)">&nbsp;</span>, being of reasonably sound mind and an unreasonably hopeful heart, hereby enter into the following agreement with myself, effective immediately and renewable daily:</div>
  <div class="col" style="gap:.1in;flex:none">${[
   ['Tell myself the truth first.','Before the group chat, before the Notes app, before the story gets edited for an audience.'],
   ['Keep standards, not scorecards.','I will know what I need without turning it into a weapon, a test, or a reason to leave early.'],
   ['Own my part, not anyone&rsquo;s mistreatment.','I take responsibility for my choices and patterns. I never take responsibility for another person&rsquo;s cruelty, coercion or control.'],
   ['Not abandon myself to keep someone.','No amount of chemistry is worth my values, my sleep or my sense of self.'],
   ['Stay hopeful on purpose.','Cynicism is just disappointment wearing a blazer. I will take it off.'],
   ['Return to this journal when I spiral.','Before the 11 p.m. text, I will write the draft here first.']
  ].map((c,i)=>`<div class="clause"><div class="no">${i+1}</div><div><div class="t">${c[0]}</div><div class="d">${c[1]}</div></div></div>`).join('')}</div>
  <div class="wr grow"><div class="prompt"><b>Addendum</b>My own clauses, in my own words:</div><div class="lines"></div></div>
  <div class="frow" style="align-items:flex-end;flex:none;gap:.2in">
    <div><div class="sigline"></div><div class="sigcap">Signature</div></div>
    <div style="flex:.5"><div class="sigline"></div><div class="sigcap">Date</div></div>
    <div><div class="sigline"></div><div class="sigcap">Witness (a friend who tells the truth)</div></div>
    <div style="flex:none;width:.72in">${A.waxSeal('FTHR').replace('<svg','<svg width="66" height="66"')}</div></div>
</div>`, {tpl:'contract-self', fine:'Terms are non-binding but morally persuasive.'}) };

/* ============================ SECTION I — THE MIRROR ============================ */
D.I = {
  essayTitle:'The honest glass',
  essay:['An antique mirror lies a little. The silvering flakes, the glass warps, the gilt frame has seen things, and yet it is the most honest object in the room, because it only ever shows you who showed up.',
         'Dating works like that. We spend years studying the faces across the table, decoding the pauses and annotating the texts, while the one face we keep walking past is our own. This section is the glass. You will look at your patterns, your standards, your double standards, the story you tell about why it never worked, and the version your best friend tells after you leave the room.',
         'It will not always flatter you. It isn&rsquo;t meant to. It is meant to be accurate, and accuracy is a kind of tenderness. Look long enough to learn something. Not so long that you start fighting your reflection.'],
  quote:'You deserve the love you desire, but are you willing to do the inner work to receive it?',
  edu:'Self-awareness means noticing what you reach for, what you avoid, and what you repeat. It is not self-criticism. A useful test for every answer in this section: <i>could a kind friend say this sentence to me?</i> If it&rsquo;s cruel, it isn&rsquo;t insight. If it&rsquo;s accurate and gentle, it is.',
  fine:'Hindsight is 20/20. Foresight is a journal entry.',
  closing:{ title:'The Glass, <i>Again</i>', sub:'You have looked. Now say what you saw.', intro:'Reread the section in your head, not on the page. Then answer without editing.',
    blocks:[L('The truest thing I learned about myself in this section:',{tag:'Truth',g:1}),L('The pattern I am most ready to change:',{tag:'Pattern',g:1}),L('What I will do differently this month, in one observable behavior:',{tag:'Action',g:1}),L('Something kind I want to say to the person who did this work:',{tag:'Tenderness',n:3})] },
  inter:{ quote:'The mirror is not asking you to be perfect. It is asking you to be present.', line:'Pause. Drink some water. Text no one. Feel your feet on the floor.', stickers:[{t:'Mirror, mirror',i:'i-star'},{t:'Owned my part',i:'i-check'},{t:'Honest hour',i:'i-moon'},{t:'Gold star self',i:'i-heart'},{t:'Audited & survived',i:'i-scale'},{t:'Glass half hopeful',i:'i-rose'}], fine:'Stickers are optional. Self-respect is not.' },
  monthly:{ blocks:[L('Three moments this month when I showed up as the partner I want to be:',{tag:'Proud',n:4}),L('One moment I would handle differently, and exactly how:',{tag:'Redo',n:4}),L('A pattern I caught in real time (even if I couldn&rsquo;t stop it yet):',{tag:'Caught',n:3}),CK('Practice tracker — tick what I did this month',['I said what I wanted, plainly','I asked a real question and listened to the answer','I paused before I reacted','I told a friend the truth, not the highlight reel','I did something kind for myself that cost no one else anything','I let a good thing be good'],{two:true}),L('A promise I can actually keep next month:',{tag:'Promise',g:1}),HG([['How honest was I with myself?'],['How gentle was I while doing it?']])], fine:'Progress is mostly noticing a little sooner each time.' },
  free:{ title:'Marginalia', sub:'Space for what the exercises missed.', hand:'the best insights show up after you close the book — catch them here ♡', fine:'Scribble. Doodle. Confess. Repeat.' }
};

EX['red-flags-own'] = { id:'red-flags-own', no:1, title:'My Own <i>Red Flags</i>', sub:'Before the registry of their flags, the registry of yours.',
  rules:'Tick what you have genuinely done in dating. Patterns aren&rsquo;t verdicts; they are information. Naming them is the first act of changing them.',
  blocks:[CK('I have…',['gone quiet instead of saying what was wrong','kept someone around while knowing I wasn&rsquo;t interested','tested someone instead of asking them directly','compared a new person to an ex, out loud','ghosted, faded or &ldquo;slow-faded&rdquo; instead of ending things','been unavailable, then wondered where all the available people went','made someone guess what I wanted','kept score of who texted/planned/paid last','said &ldquo;I&rsquo;m fine / I&rsquo;m chill&rdquo; and was neither',{t:'other:'}],{}),
    L('My top three, and the story I usually tell about each one:',{tag:'The big three',n:5}),
    COL(L('What this pattern protects me from:',{tag:'Its job',n:3}),L('What it costs the people I date, and me:',{tag:'Its price',n:3})),
    L('One small, observable change I can try on the next date:',{tag:'Experiment',g:1,hand:'smaller than you think'}),
    N('hand','a flag is a signal, not a sentence ♡ &mdash; and so are yours.')],
  fine:'If it can be said to a friend in a rage, it can be said to a date in a calm voice.' };

// Mirror Test spread — left has the antique mirror
EX['mirror-test'] = { id:'mirror-test', no:2, title:'The Mirror Test', pages:[
 { render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
   ${head({kicker:'Exercise 02 · The Mirror · part 1 of 2', title:'The Mirror <i>Test</i>', sub:'Stand in front of the glass. Describe who actually shows up on dates.', size:'sm'})}
   <div class="mirror-frame"><div style="position:absolute;inset:0">${A.mirrorFrame().replace('<svg','<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%"')}</div>
     <div class="mirror-in" style="width:46%;gap:.05in">
       <div class="cap ctr" style="color:var(--lipstick)">in the glass</div>
       ${['When I&rsquo;m dating, I tend to be…','The part of me I show first…','The part I hide until I&rsquo;m sure…','What I am like when I&rsquo;m scared…'].map(p=>`<div class="wr"><div class="prompt" style="font-size:10pt">${p}</div><div class="lines n2"></div></div>`).join('')}
       <div class="ctr">${A.use('i-heart','ico')}</div></div>
     <div class="note-hand" style="position:absolute;left:0;top:1.2in;width:.82in;font-size:9.5pt;transform:rotate(-6deg)">be specific. &ldquo;nice&rdquo; doesn&rsquo;t count.</div>
     <div class="note-hand" style="position:absolute;right:0;bottom:1.1in;width:.86in;font-size:9.5pt;transform:rotate(5deg)">no flattering filters ♡</div></div>
 </div>`, {tpl:'mirror-test-L', fine:'Objects in the mirror are closer than they appear.'}) },
 { render:(n)=>chrome(n, `<div class="pg" style="gap:.12in">
   ${head({kicker:'The Mirror Test · part 2 of 2', title:'The Second <i>Opinion</i>', sub:'A mirror shows one angle. Ask someone who loves you and will tell the truth.'})}
   ${N('rules','Choose one trusted person. Ask these three questions, <b>write down what they say without defending yourself</b>, and thank them. You&rsquo;re collecting data, not winning a debate.')}
   ${renderBlock(F(['Who I asked',2],'Date'))}
   <div class="wr grow"><div class="prompt"><b>Ask</b>&ldquo;What do I do in dating that I might not see?&rdquo;<span class="hand">their answer</span></div><div class="lines"></div></div>
   <div class="wr grow"><div class="prompt"><b>Ask</b>&ldquo;When have you seen me at my best in love?&rdquo;<span class="hand">their answer</span></div><div class="lines"></div></div>
   <div class="wr grow"><div class="prompt"><b>Ask</b>&ldquo;What would you want for me that I might be settling on?&rdquo;<span class="hand">their answer</span></div><div class="lines"></div></div>
   <div class="box blush" style="flex:none"><span class="lbl">Reconcile the reflections</span><div class="cols2" style="margin-top:.05in"><div class="wr"><div class="prompt" style="font-size:10pt">Where we agree:</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">Where it surprised me:</div><div class="lines n2"></div></div></div></div>
 </div>`, {tpl:'mirror-test-R', fine:'Defensiveness is just a mirror you haven’t looked into yet.'}) } ] };

EX['type-type'] = { id:'type-type', no:3, title:'Am I My <i>Type&rsquo;s Type?</i>', sub:'You know who you are drawn to. Do they feel the same way about who you are?',
  rules:'Be honest about what you offer day to day, not just on your best night. This isn&rsquo;s about your worth; it&rsquo;s about fit.',
  blocks:[COL(STACK([H2('My type, on paper'),L('Five traits I&rsquo;m reliably drawn to:',{n:5}),L('What those traits promise me:',{n:3})]),STACK([H2('My type, looking at me'),L('Five things I&rsquo;d guess they look for:',{n:5}),L('What I actually offer on an ordinary Tuesday:',{n:3})])),
    RAW(`<div style="display:flex;justify-content:center;flex:none"><svg viewBox="0 0 300 130" style="width:3.1in"><circle cx="105" cy="65" r="56" fill="#EAB0C0" fill-opacity=".55" stroke="#671D35" stroke-width="1.2"/><circle cx="195" cy="65" r="56" fill="#B69860" fill-opacity=".35" stroke="#671D35" stroke-width="1.2"/><text x="66" y="62" font-family="Bodoni Moda,serif" font-style="italic" font-size="11" fill="#671D35" text-anchor="middle">what I want</text><text x="234" y="62" font-family="Bodoni Moda,serif" font-style="italic" font-size="11" fill="#671D35" text-anchor="middle">what they want</text><text x="150" y="60" font-family="Libre Baskerville,serif" font-weight="700" font-size="7" letter-spacing="2" fill="#671D35" text-anchor="middle">THE</text><text x="150" y="72" font-family="Libre Baskerville,serif" font-weight="700" font-size="7" letter-spacing="2" fill="#671D35" text-anchor="middle">OVERLAP</text></svg></div>`),
    L('Where we genuinely overlap (be generous, then be honest):',{tag:'Overlap',n:2}),
    PILLS(['I&rsquo;m attracted to a person','I&rsquo;m attracted to a project','Both, depending on the week','I don&rsquo;t know yet'],{label:'Tick the one that&rsquo;s truest'}),
    L('If my type and I would struggle, what is the one thing I would have to change, and what is the one thing I should never pretend about?',{tag:'Verdict',g:1})],
  fine:'Being someone’s type and being someone’s person are two different appointments.' };

EX['shadow'] = { id:'shadow', no:4, title:'My Romantic <i>Shadow</i>', sub:'The parts of ourselves we disown tend to show up in what irritates us.',
  rules:'&ldquo;Shadow&rdquo; here is a metaphor borrowed from depth psychology: the traits we avoid claiming. Answer playfully. You can&rsquo;t get this one wrong, only avoid it.',
  blocks:[N('edu','Notice whether the trait that bothers you most in other people also has a smaller, quieter version in you. This isn&rsquo;t a diagnosis or a proven test, just a prompt for curiosity. Discuss deeper work with a licensed therapist if it stirs a lot up.',{label:'A note on the metaphor',review:true}),
    L('Three traits in people I date that make my skin crawl:',{tag:'Irritants',n:3}),
    L('Where does a milder version of each live in me?',{tag:'Echoes',n:4}),
    L('Something I secretly want in love but pretend I don&rsquo;t:',{tag:'The secret want',n:3}),
    L('If my shadow wrote my dating profile, the first line would be…',{tag:'The profile',n:2,hand:'tell the truth, make it funny'}),
    L('What would it look like to welcome that part instead of exiling it?',{tag:'Invitation',g:1})],
  fine:'You can’t integrate what you keep editing out of the story.' };

EX['attachment'] = { id:'attachment', no:5, pages:[
 { title:'Attachment <i>Patterns</i>', sub:'A map of how you move when closeness gets real.',
   rules:'Fill in the table from real moments, not ideal ones. You are mapping <b>patterns</b>, not collecting a label.',
   blocks:[T(['When…','I feel','I tend to do','What I wish I&rsquo;d done'],[['They go quiet for a day'],['They want more closeness than I do'],['We disagree'],['They cancel plans'],['They say &ldquo;I love you&rdquo; first'],['I say it first']],{rl:true,cls:'xt',w:['1.2in','','','']}),
   N('edu','Researchers who study how adults bond describe common patterns, often called <b>secure</b>, <b>anxious</b>, <b>avoidant</b> and <b>disorganized / fearful-avoidant</b>. They describe <i>tendencies</i> that can shift with time, effort and partner; a journal can&rsquo;t diagnose or type you. If this topic resonates, explore it with a licensed clinician.',{label:'Vocabulary, not verdicts',review:true}),
   L('Which row surprised me, and why?',{tag:'Noticing',g:1}),
   N('hand','You can have a pattern and not be your pattern.')],
   fine:'Everyone is somebody’s avoidant and somebody’s too-much.' },
 { title:'Attachment <i>Patterns</i>', sub:'Now translate it into practice.', kick:'Attachment Patterns · part 2 of 2',
   blocks:[SL('When I feel unsure of someone, I lean toward…','pursuing / seeking reassurance','pulling back / needing space'),
   L('What helps me feel steady, in a relationship and out of one:',{tag:'Steadying',n:4}),
   L('What I need a partner to know about how I handle closeness, in plain language:',{tag:'User manual',n:4,hand:'(the version you&rsquo;d say on a good day)'}),
   L('Someone who is steady for me would…',{tag:'The stabilizer',n:3}),
   L('One pattern I&rsquo;m ready to practice differently, and a tiny first step:',{tag:'Practice',g:1}),
   RAW(`<div class="box blush" style="flex:none"><span class="lbl">Reminder</span><div class="body sm" style="margin-top:.02in">A pattern explains behavior; it does not excuse it, and it never makes you responsible for how someone else treats you.</div></div>`)],
   fine:'“Secure” is not a personality; it’s a practice.' } ] };

EX['triggers'] = { id:'triggers', no:6, title:'Emotional <i>Triggers</i>', sub:'A trigger is a tender spot, not a character flaw.',
  rules:'Log up to five recent moments when your reaction was bigger than the event. Fill the row in left to right, after you&rsquo;ve calmed down.',
  blocks:[T(['The moment','Body signal','The story I told','Old echo','What would help'],5,{cls:'xt'}),
    COL(STACK([L('My fastest ways to calm down:',{tag:'Soothe',n:4}),L('Who I call, and who I don&rsquo;t:',{tag:'Support',n:2})]),STACK([L('What I can ask a partner for when I&rsquo;m activated:',{tag:'The ask',n:4}),L('What I can ask <i>myself</i> before I text:',{tag:'The pause',n:2})])),
    HT('Intensity of my usual reaction (1 = flicker, 5 = wildfire)'),
    L('The sentence I want to remember next time:',{tag:'Mantra',g:1,hand:'&ldquo;I&rsquo;m allowed to take a minute.&rdquo;'})],
  fine:'Your nervous system is fast. Your values are slower. Let them catch up.' };

EX['audacity'] = { id:'audacity', no:7, title:'The Audacity <i>Audit</i>', sub:'Rated from &ldquo;fair&rdquo; to &ldquo;who is she?&rdquo;',
  rules:'In column one, list what you want from a partner. In column two, honestly list what you currently offer. Then rate the gap. This is humor with a spine.',
  blocks:[T(['I want someone who…','Do I offer it?','The gap'],[['…is emotionally available'],['…communicates clearly'],['…plans thoughtful dates'],['…is financially stable'],['…keeps their word'],['…grows and goes to therapy/learns'],['']],{cls:'tall',w:['2.5in','1.4in','']}),
    RAW(`<div class="pills" style="flex:none"><span class="lbl" style="padding-top:.04in;margin-right:.04in">Audacity rating</span>${['Fair','Reasonable-ish','Bit much','Audacious','Who is she?!'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>`),
    L('Where my &ldquo;audacity&rdquo; is actually a boundary in a funny hat:',{tag:'Keep',n:3}),
    L('Where I need to match what I request:',{tag:'Match',n:3}),
    L('A standard I&rsquo;m keeping exactly as is, with zero apology:',{tag:'No notes',g:1})],
  fine:'The audacity is rarely the want. It’s the “and I don’t have to give any of it.”' };

EX['double-standards'] = { id:'double-standards', no:8, title:'My Double <i>Standards</i>', sub:'Same behavior, different verdict, depending on who is doing it.',
  rules:'For each behavior, write how you judge it when <b>they</b> do it and when <b>you</b> do. Look for the gaps.',
  blocks:[T(['Behavior','When they do it','When I do it','What that tells me'],[['Replies slowly'],['Cancels plans'],['Talks about an ex'],['Keeps options open'],['Needs alone time'],['Stays friends with exes'],['Checks my phone / socials'],['']],{rl:true,cls:'tall',w:['1.1in','','','']}),
    L('The double standard I&rsquo;m most surprised by:',{tag:'Exhibit',n:3}),
    L('Where I want the rule to be the same for both of us:',{tag:'Equal protection',g:1}),
    N('hand','a standard that only works one way isn’t a standard. it’s a preference with a lobbyist.')],
  fine:'If it’s fine for you, it’s fine for them. If not, discuss, don’t litigate.' };

EX['unlearning'] = { id:'unlearning', no:9, title:'The Unlearning <i>List</i>', sub:'Beliefs about love you inherited without ever signing for them.',
  rules:'Write what you were taught, where it came from, and what you want to believe instead. Strike through the old line with great ceremony.',
  blocks:[T(['I was taught…','From whom or what','I now choose to believe'],[['&ldquo;Love should be effortless.&rdquo;'],['&ldquo;Don&rsquo;t seem too eager.&rdquo;'],['&ldquo;Good partners don&rsquo;t need much.&rdquo;'],[''],['']],{cls:'tall',w:['2.4in','1.2in','']}),
    L('The belief that has cost me the most:',{tag:'Costly',n:3}),
    L('What changes if I truly believe the new version?',{tag:'The edit',g:1}),
    RAW(`<div class="ctr" style="flex:none"><span class="stamp merlot">Unlearned</span></div>`)],
  fine:'Movies are two hours. Relationships are Tuesdays.' };

// Apology Workshop spread
EX['apology'] = { id:'apology', no:10, pages:[
 { title:'The Apology <i>Workshop</i>', sub:'Draft the apology. Do not send it yet.',
   rules:'Choose someone you may have hurt: an ex, a date, a friend. The point of drafting is to <b>practice ownership</b>, not to earn forgiveness.',
   blocks:[F(['To:',2],'Date'),
   L('What I did, plainly, with no &ldquo;but&rdquo; and no &ldquo;if&rdquo;:',{tag:'1 · Name it',n:3}),
   L('The impact I understand it had on them:',{tag:'2 · The impact',n:3}),
   L('What I am sorry for, in my own words:',{tag:'3 · Own it',n:3}),
   L('What I will do differently:',{tag:'4 · Change',n:2}),
   L('What I will not ask for in return (forgiveness, response, a reply):',{tag:'5 · Release',n:2}),
   L('The final draft, if I decide to send it:',{tag:'Final copy',g:1})],
   fine:'“I’m sorry you feel that way” is not an apology. It’s a weather report.' },
 { title:'The Apology <i>Workshop</i>', kick:'Apology Workshop · part 2 of 2', sub:'Check it, then decide.',
   blocks:[CK('Before I send it, check:',['It&rsquo;s about their experience, not my guilt','No &ldquo;but,&rdquo; &ldquo;if,&rdquo; or &ldquo;you also…&rdquo;','I am not asking them to make me feel better','I am okay if they never respond','Sending it is safe and wanted (no contact orders or safety concerns)','I considered whether silence or a changed behavior would serve them better']),
   BX('Apologies owed to me', [L('Someone owes me one. What I would need to hear, and what I will do if I never hear it:',{n:5})],{cls:'blush'}),
   L('An apology I owe <b>myself</b>:',{tag:'Self',n:4}),
   L('What I learned about repair from writing this:',{tag:'Learned',g:1}),
   N('imp','Accountability is for your own behavior. It is never your job to apologize for someone else&rsquo;s abuse, or to reopen contact with anyone who frightened or controlled you.',{label:'Not every apology should be sent'})],
   fine:'Sorry is a verb. It needs follow-through.' } ] };

EX['green-own'] = { id:'green-own', no:11, pages:[
 { title:'My Own <i>Green Flags</i>', sub:'A fair audit includes the evidence in your favor.',
   rules:'Tick every one that&rsquo;s honestly true most of the time. Then back it up with evidence.',
   blocks:[CK('I am…',['honest even when it&rsquo;s inconvenient','a good listener (not just waiting to reply)','consistent: my actions match my words','kind to waiters, exes and strangers','able to apologize and mean it','curious about other people&rsquo;s inner lives','generous without keeping score','able to say &ldquo;no&rdquo; without a speech','good at celebrating other people','able to be alone without being lonely',{t:'also:'},{t:'also:'}],{two:true}),
   L('Receipts: a time I proved one of these green flags:',{tag:'Evidence',n:4}),
   L('A compliment I tend to deflect, and what it might mean if I accepted it:',{tag:'Accept',g:1})],
   fine:'You are allowed to be both a work in progress and a good catch.' },
 { title:'My Own <i>Green Flags</i>', kick:'My Own Green Flags · part 2 of 2', sub:'Gold-star gallery: collect proof.',
   blocks:[RAW(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:.14in;flex:none">
     <div class="sticky" style="--r:-1.5deg"><div class="lbl">Things people thank me for</div><div class="lines n4" style="margin-top:.05in"></div></div>
     <div class="sticky cream" style="transform:rotate(1.4deg)"><div class="lbl">What friends say they&rsquo;d choose me for</div><div class="lines n4" style="margin-top:.05in"></div></div></div>`),
   L('A time I loved well, and what exactly I did:',{tag:'Case study',n:4}),
   L('Three green flags I want to <i>keep</i> as I date more:',{tag:'Keepers',n:3}),
   L('What the right person will get to enjoy about me that I rarely advertise:',{tag:'The fine print I forget',g:1}),
   RAW(`<div style="display:flex;gap:.12in;justify-content:center;flex:none">${['Green flag energy','Gold star','Generous heart'].map((t,i)=>`<div class="sticker ${['gold','','red'][i]}" style="--r:${[-6,4,-3][i]}deg">${A.use('i-flag','')}${t}</div>`).join('')}</div>`)],
   fine:'Self-esteem isn’t arrogance; it’s accurate accounting.' } ] };

EX['becoming'] = { id:'becoming', no:12, pages:[
 { title:'The Partner I Am <i>Becoming</i>', sub:'Write the profile you want to be able to live up to.',
   rules:'This isn&rsquo;t perfection. It&rsquo;s direction. Write it in present tense, as if she, he or they already exists.',
   blocks:[RAW(`<div class="frow" style="gap:.18in;flex:none"><div class="col" style="flex:1;gap:.04in">${renderBlock(F('Name I want to be known by'))}${renderBlock(F('Known for'))}${renderBlock(F('Currently learning'))}${renderBlock(F('Love language, in my words'))}</div><div class="polaroid" style="width:1.3in;height:1.6in;flex:none;transform:rotate(-2deg)"><div class="ph">Future me<br>(or a vibe)</div><div class="cap2"></div></div></div>`),
   L('At my best, when we disagree, I…',{tag:'In conflict',n:3}),
   L('At my best, when I&rsquo;m scared, I…',{tag:'In fear',n:3}),
   L('What I bring to an ordinary Tuesday:',{tag:'The everyday',n:3}),
   L('What I will not do to keep a relationship:',{tag:'Never',g:1})],
   fine:'You don’t have to be done to be dateable. You have to be honest about the draft.' },
 { title:'The Partner I Am <i>Becoming</i>', kick:'The Partner I Am Becoming · part 2 of 2', sub:'From the portrait to the practice.',
   blocks:[T(['Habit I&rsquo;m practicing','Why it matters','Week 1','Week 2','Week 3','Week 4'],5,{cls:'tall',w:['1.5in','1.3in','','','','']}),
   RAW(`<div style="font:italic 500 10pt var(--f-serif);color:var(--ink-70);margin-top:-.08in">Tick the circle for each week you practiced it. Partial credit is real credit.</div>`),
   L('A letter from the partner I&rsquo;m becoming, to the me writing this today:',{tag:'Dear me,',g:1,hand:'start with &ldquo;I&rsquo;m proud of you for…&rdquo;'}),
   BX('The promise', [L('I commit to becoming the partner I would want, starting with this:',{n:2})],{cls:'dbl'})],
   fine:'Be the person you are looking for, in the places where it’s free.' } ] };

EX['mirror-check'] = { id:'mirror-check', no:13, title:'The Mirror <i>Checklist</i>', sub:'Readiness is not perfection; it&rsquo;s a few honest yeses.', rules:'Tick what&rsquo;s currently true. Circle what you&rsquo;ll work on next. Come back in three months.',
  blocks:[CK('Self-awareness',['I can name my last three dating patterns','I know what my emotional triggers feel like in my body','I can tell the difference between a boundary and a punishment']),
   CK('Accountability',['I have apologized, or decided not to, with a reason','I can describe my part in my last situationship without blaming or erasing myself','I don&rsquo;t blame myself for anyone&rsquo;s mistreatment']),
   CK('Readiness',['I&rsquo;m dating from curiosity, not panic','I can be alone without it feeling like a verdict','I can say what I want out loud']),
   HG([['My readiness today','(a feeling, not a grade)'],['My willingness to keep growing']]),
   L('One thing I&rsquo;m proud of and one I&rsquo;ll keep working on:',{tag:'Final read',g:1})],
  fine:'Ready is a direction, not a destination.' };

module.exports = { EX, D };
