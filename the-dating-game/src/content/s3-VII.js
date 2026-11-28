const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};
const roman = ['','I','II','III','IV','V','VI','VII','VIII'];
const alpha = ()=>`<div class="alpha">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c=>`<span>${c}</span>`).join('')}</div>`;

D.VII = {
  essayTitle:'The book that was never about numbers',
  essay:['Once upon a time, a little black book was the most dangerous object in a person&rsquo;s coat: names, numbers, notes in the margin (<i>likes jazz; hates mornings; do not seat next to the ex</i>). Today we keep the same book in our Notes apps, under titles like &ldquo;Dating Log&rdquo; and &ldquo;do not text.&rdquo; A record like that can be a weapon or a mirror.',
         'This one is a mirror with an index. You will document people the way a good novelist does: observed details, not verdicts. What happened. What you felt. Who you were in the room. Hearts rate <b>your experience</b>. Nobody in this book receives a score for being a person.'],
  quote:'Write them down. Not to keep score, but to keep the story straight.',
  edu:'<b>How the book works.</b> Start a <b>Profile</b> when someone interesting enters the story. Fill in a <b>Date Debrief</b> within 24 hours of each date, while the details are warm. Use aliases or initials, keep the book private, and never post identifying details. Every profile has room for six dates; use the Roster and trackers at the end to zoom out.',
  extra:{t:'RAW',html:`<div class="cols3" style="flex:none;gap:.1in">${[['Profile','who they are, and what I noticed'],['Date ×6','what happened, and who I was'],['Trackers','patterns across people']].map(([a,b],i)=>`<div class="box ${i===1?'blush':''} ctr" style="padding:.06in"><div style="font:italic 600 14pt var(--f-display);color:var(--lipstick)">${a}</div><div class="fine">${b}</div></div>`).join('')}</div>`},
  fine:'Names have been changed to protect the innocent (and the not-so-innocent).',
};

EX['roster'] = { id:'roster', no:1, title:'Dating <i>Roster</i>', sub:'The view from above: who is in your story right now?',
  rules:'Update this page monthly. It isn&rsquo;t a ranking; it&rsquo;s a mirror for your attention and energy.',
  blocks:[T(['#','Alias','Where we met','Status','Dates','Next step'],8,{cls:'tall',w:['.3in','1.1in','1.2in','1in','.5in','']}),
    PILLS(['Curious','Casual','Getting serious','Paused','Exclusive','Ended kindly','Ended roughly'],{label:'Status key'}),
    COL(L('Who am I spending the most energy on, and does it match my intentions?',{tag:'Attention audit',n:4}),L('Who is a source of calm, and who is a source of static?',{tag:'Energy',n:4})),
    L('One adjustment I&rsquo;ll make to how I spend my time and heart this month:',{tag:'Adjust',g:1}),
    RAW(`<div class="fx" style="gap:.14in;justify-content:center;flex:none">${[['Roster updated','i-check'],['Honest audit','i-scale']].map(([t,i],k)=>`<div class="sticker ${['gold',''][k]}" style="width:.7in;height:.7in;padding:.07in;font-size:4.6pt;--r:${[-5,5][k]}deg">${A.use(i,'')}${t}</div>`).join('')}</div>`)],
  fine:'Keep your roster honest, and your standards higher than your phone battery.' };

EX['profile'] = { id:'profile', no:2, render:(n,ctx)=>{ const k=ctx.k; return chrome(n, `${alpha()}<div class="pg" style="gap:.09in">
  <div class="fx" style="justify-content:space-between;align-items:flex-end;flex:none"><div><div class="kicker" style="margin-bottom:.04in">Profile no. ${roman[k]} · of VIII</div><div class="h1 sm" style="font-size:22pt">Little Black <i>Book</i></div></div><span class="stamp merlot" style="font-size:7pt">Entry ${String(k).padStart(2,'0')}</span></div>
  <div class="frow" style="gap:.18in;flex:none">
   <div class="col" style="gap:.02in;flex:1.5">${renderBlock(F(['Name or alias',1]))}${renderBlock(F(['Age',.7],['Birthday',1]))}${renderBlock(F('Occupation'))}${renderBlock(F('How we met'))}</div>
   <div class="polaroid" style="width:1.22in;height:1.52in;transform:rotate(2.5deg);flex:none"><div class="ph">Optional photo<br>(or doodle)</div><div class="cap2"></div><div class="tape" style="left:.3in;top:-.1in;width:.6in"></div></div></div>
  <div class="wr" style="flex:none"><div class="lbl">Relationship intentions (what they&rsquo;ve said, not what I assume)</div><div class="pills">${['Friendship','Something casual','Long-term','Marriage-minded','Not sure / unclear','Hasn&rsquo;t said'].map(x=>`<span class="pill">${x}</span>`).join('')}</div></div>
  <div class="cols2" style="gap:.18in;flex:none"><div class="wr"><div class="prompt" style="font-size:10pt">First impression</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">Shared interests</div><div class="lines n2"></div></div></div>
  <div class="box" style="flex:none;padding:.05in .1in"><span class="lbl">Astrological placements, if known <span class="fine" style="text-transform:none;letter-spacing:0">(optional · symbolic only)</span></span><div class="frow" style="gap:.06in;margin-top:.02in">${['Sun','Moon','Rising','Venus','Mars'].map(x=>`<div class="field" style="flex:1"><span class="lbl" style="font-size:5.2pt">${x}</span><span class="ln" style="height:.22in"></span></div>`).join('')}</div></div>
  <div class="cols2" style="gap:.14in;flex:1;min-height:0">
   <div class="box" style="border-color:#4F7D5C;display:flex;flex-direction:column;min-height:0;padding:.06in .1in"><span class="lbl" style="color:#4F7D5C">Observed green flags</span><div class="lines" style="flex:1"></div></div>
   <div class="box" style="border-color:var(--lipstick);display:flex;flex-direction:column;min-height:0;padding:.06in .1in"><span class="lbl" style="color:var(--lipstick)">Observed yellow / red flags</span><div class="lines" style="flex:1"></div></div></div>
  <div class="cols2" style="gap:.18in;flex:none"><div class="wr"><div class="prompt" style="font-size:10pt">Compatibility observations <span class="hand sm">(behavior &amp; values, not vibes)</span></div><div class="lines n3"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">What this person brings out in me <span class="hand sm">(the good and the not)</span></div><div class="lines n3"></div></div></div>
  <div class="wr" style="flex:none"><div class="lbl">Current romantic status</div><div class="pills">${['Just met','Dating','Seeing exclusively','Friends','On pause','Ended'].map(x=>`<span class="pill">${x}</span>`).join('')}</div></div>
</div>`, {tpl:'profile', fine:`Profile ${k} of 8 · Everyone has a file. You do too.`}); } };

const dateNumeral = ['','one','two','three','four','five','six'];
EX['debrief'] = { id:'debrief', no:3, render:(n,ctx)=>{ const k=ctx.k, d=ctx.d; const hearts = (a,b)=>`<div class="rate" style="padding:.015in 0"><span class="lbl" style="font-size:5.8pt">${a}</span><span class="hearts sm">${H5(5)}</span></div>`;
  return chrome(n, `<div class="pg" style="gap:.08in">
  <div class="fx" style="justify-content:space-between;align-items:flex-end;flex:none"><div><div class="kicker" style="margin-bottom:.03in">Date debrief · profile ${roman[k]}</div><div class="h1 sm" style="font-size:22pt">Date <i>No. ${d}</i></div></div>
    <div style="display:flex;gap:.04in;align-items:center"><span class="lbl">Date</span>${[1,2,3,4,5,6].map(i=>`<span style="width:.2in;height:.2in;border-radius:50%;border:.8pt solid var(--merlot);display:inline-flex;align-items:center;justify-content:center;font:700 6pt var(--f-text);${i===d?'background:var(--merlot);color:var(--parchment)':'color:var(--merlot)'}">${i}</span>`).join('')}</div></div>
  <div class="frow" style="gap:.15in;flex:none">${renderBlock(F(['Name or alias',1.3]))}${renderBlock(F(['Date &amp; location',1.7]))}</div>
  <div class="fx" style="gap:.08in;align-items:center;flex:none"><span class="lbl">Who initiated</span><span class="pills">${['Me','Them','Both','The app / a friend'].map(x=>`<span class="pill">${x}</span>`).join('')}</span></div>
  <div class="frow" style="gap:.14in;flex:none;align-items:stretch"><div class="wr" style="flex:1.5"><div class="prompt" style="font-size:10pt">What we did</div><div class="lines n3"></div></div><div class="memo" style="flex:.8;min-height:.8in">ticket · photo<br>receipt · memento</div></div>
  <div class="box" style="flex:none;padding:.05in .12in"><div class="cols2" style="gap:.28in"><div>${hearts('Physical chemistry')}${hearts('Emotional connection')}${hearts('Intellectual connection')}</div><div>${hearts('Communication')}${hearts('Comfort &amp; safety')}${hearts('Mutual effort')}</div></div><div class="fine" style="margin-top:.02in">Hearts describe <b>my experience</b> and perceived fit; they are never a rating of this person&rsquo;s worth.</div></div>
  <div class="wr grow" style="min-height:.9in"><div class="prompt" style="font-size:10pt">Observations &amp; memories <span class="hand sm">(the funny thing, the thing they said…)</span></div><div class="lines"></div></div>
  <div class="cols2" style="gap:.18in;flex:none"><div class="wr"><div class="prompt" style="font-size:10pt">What I learned about them</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">What I learned about myself</div><div class="lines n2"></div></div>
   <div class="wr"><div class="prompt" style="font-size:10pt">How they showed up</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">How I showed up</div><div class="lines n2"></div></div></div>
  <div class="wr" style="flex:none"><div class="prompt" style="font-size:10pt">What I communicated <span class="hand sm">(wants, boundaries, feelings, or nothing yet)</span></div><div class="lines n2"></div></div>
  <div class="fx" style="gap:.1in;align-items:flex-end;flex:none"><span class="lbl" style="padding-bottom:.04in">Another date?</span><span class="pills" style="padding-bottom:.02in">${['Yes, please','Maybe','No, thank you'].map(x=>`<span class="pill">${x}</span>`).join('')}</span><span class="field" style="flex:1"><span class="lbl">because</span><span class="ln"></span></span></div>
</div>`, {tpl:'debrief', fine:`Date ${d} of 6 · Memory fades. Ink doesn’t.`}); } };

EX['words-actions'] = { id:'words-actions', no:4, title:'Words <i>vs. Actions</i>', sub:'Believe what the pattern shows.',
  rules:'Log what someone <b>said</b> they&rsquo;d do, and what they <b>did</b>. Look for a pattern over time, not a single slip. Then do the same for yourself.',
  blocks:[BX('Them', [T(['Date','What they said','What they did','Match?'],5,{cls:'tall',w:['.6in','','','.7in']}),RAW(`<div class="pills" style="margin-top:.05in"><span class="lbl" style="margin-right:.05in;padding-top:.03in">Match key</span>${['Yes','Partly','Not yet','No'].map(x=>`<span class="pill">${x}</span>`).join('')}</div>`)],{cls:'dbl'}),
    BX('Me', [T(['Date','What I said','What I did','Match?'],3,{cls:'tall',w:['.6in','','','.7in']})],{cls:'blush'}),
    L('The pattern I notice, in both columns:',{tag:'Pattern',n:3}),
    L('A time my words and actions didn&rsquo;t match, and what I want to do about it:',{tag:'Integrity',g:1}),
    N('hand','one slip is human. a pattern is a message. ✎')],
  fine:'Actions are the only language with no accent.' };
EX['delusion-detox'] = { id:'delusion-detox', no:5, title:'Delusion <i>Detox</i>', sub:'Separating the facts from the fan fiction.',
  rules:'&ldquo;Delusion&rdquo; here is a joke about wishful thinking, not a clinical term. For each story you&rsquo;re telling yourself, list what you know, what you hope and what you&rsquo;re assuming.',
  blocks:[T(['The story I&rsquo;m telling','Evidence for','Evidence against','Fact / Hope / Assumption'],4,{cls:'xt',w:['1.5in','1.3in','1.3in','']}),
    CK('The 3-day detox: tick as you go',['Day 1: no re-reading the old texts','Day 1: no checking their socials','Day 2: tell one friend the unfiltered version','Day 2: ask a direct question or decide not to','Day 3: do one thing that has nothing to do with them','Day 3: write the story as if it were about a stranger'],{two:true}),
    L('The story I most want to be true, and the evidence that it is:',{tag:'The fan fiction',n:3}),
    L('What I know for certain:',{tag:'Facts only',n:2}),
    L('What I choose to do next:',{tag:'Action',g:1}),
    N('hand','hope isn’t delusion. hope that ignores evidence is just a blindfold with glitter ✦')],
  fine:'Delulu is not the solulu. Details are.' };

EX['butterflies'] = { id:'butterflies', no:6, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 06 · The Little Black Book', title:'The Butterflies <i>Report</i>', sub:'Excitement, calm or static? Your body has an opinion.', size:'sm'})}
  ${renderBlock(N('rules','Think of a person you&rsquo;re seeing. Mark on the figure where you feel it, then fill in how you feel <b>before</b>, <b>during</b> and <b>after</b> time together. Notice the pattern.'))}
  <div class="frow" style="gap:.16in;flex:none;align-items:stretch"><div style="flex:.9;display:flex;align-items:center;justify-content:center;border:.75pt solid var(--gold);background:var(--paper)"><svg viewBox="0 0 120 220" style="width:1.1in;height:2in"><g fill="none" stroke="#671D35" stroke-width="1.6" stroke-linecap="round"><circle cx="60" cy="28" r="18"/><path d="M42 54c-18 4-28 16-30 40l-4 40M78 54c18 4 28 16 30 40l4 40M42 54c4 8 10 12 18 12s14-4 18-12M42 60c-4 40-4 80 0 110l6 44M78 60c4 40 4 80 0 110l-6 44M60 66v60"/></g><g fill="#EAB0C0" opacity=".9">${[[60,90],[50,70],[70,70]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="0"/>`).join('')}</g></svg></div>
   <div style="flex:1.4" class="col">${renderBlock(CK('When I&rsquo;m around them, I feel…',['Excited and alive','Calm and settled','On edge, waiting','Energized','Drained','Like I have to perform','Safe to be silly','Unsure where I stand'],{two:true}))}</div></div>
  ${renderBlock(T(['Date / meeting','Before','During','After','Note'],5,{cls:'tall',w:['1in','.8in','.8in','.8in','']}))}
  ${renderBlock(L('Excitement and anxiety can feel alike. What is the difference in my body, honestly?',{tag:'Decode',n:3}))}
  ${renderBlock(L('After seeing them, I usually feel more like myself, or less?',{tag:'The trend',g:1}))}
  ${renderBlock(N('hand','butterflies are lovely. peace is what you build a life on ✦'))}
</div>`, {tpl:'butterflies', fine:'The body keeps the score. Listen to its notes.'}) };

EX['progress-report'] = { id:'progress-report', no:7, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  <div class="ctr" style="flex:none"><div class="cap" style="color:var(--gold)">For the Hopeful Romantics · Academy of the Heart</div><div class="h1 sm" style="margin-top:.04in">Romantic Progress <i>Report</i></div><div class="deco-rule" style="margin:.06in auto 0;width:70%">${A.use('i-heart','')}</div></div>
  ${renderBlock(F(['Student',1.6],['Term',1],['Year',.6]))}
  <table class="tbl"><tr><th>Subject</th><th style="width:1.15in">Effort</th><th style="width:1.15in">Growth</th><th style="width:1.2in">Teacher&rsquo;s comment (me)</th></tr>
   ${['Communication','Boundaries','Vulnerability','Patience','Self-trust','Receiving love','Playfulness','Repair after conflict'].map(s=>`<tr><td class="rl" style="width:1.2in;height:.4in">${s}</td><td><span class="hearts sm">${H5(5)}</span></td><td><span class="hearts sm">${H5(5)}</span></td><td></td></tr>`).join('')}</table>
  <div class="fine" style="margin-top:-.04in">Hearts reflect effort and growth, not worth. There are no failing grades in love, only incompletes.</div>
  <div class="wr grow"><div class="prompt"><b>Honors</b>What I&rsquo;m proud of this term:</div><div class="lines"></div></div>
  <div class="wr grow"><div class="prompt"><b>Needs improvement</b>The next lesson, gently:</div><div class="lines"></div></div>
  <div class="frow" style="align-items:flex-end;flex:none"><div><div class="sigline"></div><div class="sigcap">Signed, the student</div></div><div><div class="sigline"></div><div class="sigcap">Countersigned, a friend who knows</div></div><div style="flex:none;width:.7in">${A.waxSeal('FTHR').replace('<svg','<svg width="62" height="62"')}</div></div>
</div>`, {tpl:'progress-report', fine:'Promoted to the next chapter. Congratulations.'}) };

EX['monthly-recap'] = { id:'monthly-recap', no:8, render:(n)=>chrome(n, `<div class="pg" style="gap:.09in">
  ${head({kicker:'Exercise 08 · The Little Black Book', title:'Monthly Dating <i>Recap</i>', sub:'Zoom out. Count what counts.', size:'sm'})}
  <div class="frow" style="flex:none">${['Month','Year'].map(l=>`<div class="field"><span class="lbl">${l}</span><span class="ln"></span></div>`).join('')}</div>
  <div class="cols3" style="gap:.1in;flex:none">${['People met','Dates had','Honest conversations'].map(t=>`<div class="box ctr" style="padding:.05in"><div class="lbl">${t}</div><div style="height:.3in;border-bottom:.6pt solid var(--gold);margin:.04in .15in 0"></div></div>`).join('')}</div>
  <div class="cols2" style="gap:.16in;flex:none"><div class="wr"><div class="prompt" style="font-size:10pt">Best moment</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">Hardest moment</div><div class="lines n2"></div></div>
    <div class="wr"><div class="prompt" style="font-size:10pt">A green flag I saw (in them or me)</div><div class="lines n2"></div></div><div class="wr"><div class="prompt" style="font-size:10pt">A flag I&rsquo;m working on in myself</div><div class="lines n2"></div></div></div>
  ${renderBlock(HG(['My overall experience this month','How much I felt like myself','Energy gained vs. drained (hearts = gained)'],{sm:true}))}
  <div class="wr" style="flex:none"><div class="prompt" style="font-size:10pt">My intention for next month</div><div class="lines n2"></div></div>
  <div class="closing" style="flex:1;display:flex;flex-direction:column;min-height:0"><span class="lbl">Closing reflection · The Little Black Book</span><div class="prompt" style="margin:.03in 0">What did documenting these people teach me about <i>me</i>?</div><div class="lines" style="flex:1"></div></div>
</div>`, {tpl:'monthly-recap', fine:'End of volume one. Sequels are welcome.'}) };

module.exports = { EX, D };
