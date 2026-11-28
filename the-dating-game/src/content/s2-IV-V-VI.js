const { L,F,CK,HT,HG,SL,T,N,BX,COL,COL3,PILLS,RAW,SP,RULE,H2,STACK, renderBlock, chrome, head, A, H5, cb } = require('../lib');
const EX = {}, D = {};
const closeStrip = (t,n=3) => `<div class="closing" style="flex:none"><span class="lbl">Closing reflection</span><div class="prompt" style="margin-top:.03in">${t}</div><div class="lines n${n}"></div></div>`;

/* ============================ SECTION IV — THE DREAM ============================ */
D.IV = {
  essayTitle:'Dream in verbs',
  essay:['A love letter written to no one is still a love letter. The Dream is where you are allowed to be specific without being demanding: to describe the Sunday, the kitchen, the argument you&rsquo;d be proud of. The trouble with fantasies is that they are written in the passive voice: <i>a person arrives; a feeling happens</i>. Real partnerships are written in verbs: <i>we cook, we apologize, we leave the party early, we start again</i>.',
         'So here you will build a vision you can actually live in: one with sensory details, one with a second character in it, and the second character is <b>you</b>. A dream is a compass, not a catalogue. Dream boldly. Then check whether the person you are describing is someone you are also becoming.'],
  quote:'Dream in verbs, not adjectives.',
  edu:'<b>Fantasy</b> is how a relationship looks from outside. <b>Compatibility</b> is how it works on a tired Tuesday at 6 p.m. Dreaming helps you notice what you want to feel; it&rsquo;s not a hiring brief for another human being. Keep your vision specific, human and two-sided.',
  fine:'Dream big. Then do the dishes together.',
  closing:{ title:'', blocks:[] }
};
const blueprintRoom = (t,s,n=3)=>`<div class="box" style="display:flex;flex-direction:column;min-height:0;padding:.06in .1in;border-color:var(--merlot)"><div class="lbl">${t}</div><div class="fine" style="margin-bottom:.02in">${s}</div><div class="lines" style="flex:1"></div></div>`;
EX['blueprint'] = { id:'blueprint', no:1, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 01 · The Dream', title:'Dream Partner <i>Blueprint</i>', sub:'Draft the structure. Leave room for a real person to walk in.', size:'sm'})}
  ${renderBlock(N('rules','Fill each &ldquo;room&rdquo; with how this person <b>behaves</b>, not just how they look. Write verbs. Then mark the three load-bearing walls.'))}
  <div style="flex:1;min-height:0;position:relative;border:1.2pt solid var(--merlot);background:var(--paper);padding:.2in .16in .16in;display:flex;flex-direction:column;gap:.06in">
    <div style="position:absolute;top:-.1in;left:.2in;background:var(--parchment);padding:0 .08in" class="cap">Fig. 1 · Floor plan of a partnership · scale: 1 heart = 1 heart</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:.07in;flex:1;min-height:0">
      ${blueprintRoom('Character','how they treat people with no power over them')}${blueprintRoom('Communication','how we talk, listen and repair')}
      ${blueprintRoom('Affection &amp; intimacy','how closeness is offered and received')}${blueprintRoom('Lifestyle &amp; ambition','how we spend time, money and energy')}
      ${blueprintRoom('Humor &amp; play','what makes us laugh, what we do for fun')}${blueprintRoom('Values','what we protect, what we build')}</div>
    <div class="box" style="flex:none;padding:.05in .1in;border:1.2pt double var(--lipstick)"><span class="lbl" style="color:var(--lipstick)">Load-bearing walls · the three things this partnership can&rsquo;t stand without</span><div class="lines n2"></div></div>
    <svg viewBox="0 0 300 10" style="width:100%;height:.1in;flex:none"><path d="M2 5H298M2 1v8M298 1v8M2 5l8-3M2 5l8 3M298 5l-8-3M298 5l-8 3" stroke="#B69860" fill="none" stroke-width="1"/></svg>
  </div></div>`, {tpl:'blueprint', fine:'Blueprints change. Foundations shouldn’t.'}) };

EX['vision-board'] = { id:'vision-board', no:2, title:'Relationship Vision Board', pages:[
 { render:(n)=>chrome(n, `<div class="pg" style="gap:.08in">
   ${head({kicker:'Exercise 02 · The Dream · part 1 of 2', title:'Relationship <i>Vision Board</i>', sub:'Cut. Paste. Draw. Arrange what you want to feel.', size:'sm'})}
   <div class="collage" style="flex:1;min-height:0">
     <div class="polaroid" style="left:0;top:0;width:2.1in;height:2.5in;transform:rotate(-3deg)"><div class="ph">image · place we travel</div><div class="cap2"></div><div class="tape" style="left:.6in;top:-.1in"></div></div>
     <div class="sticky" style="right:0;top:.1in;width:2.05in;height:1.2in;transform:rotate(2deg)"><div class="lbl">words that feel like love</div><div class="lines n3" style="margin-top:.05in"></div></div>
     <div class="memo" style="left:2.2in;top:1.5in;width:1.5in;height:1.2in;transform:rotate(3deg)">magazine clipping<br>(a color, a fabric,<br>a mood)</div>
     <div class="polaroid" style="right:.1in;top:1.55in;width:1.7in;height:2.0in;transform:rotate(-2deg)"><div class="ph">image · a home</div><div class="cap2"></div><div class="tape gold" style="left:.4in;top:-.1in"></div></div>
     <div class="ticket" style="left:.1in;top:2.75in;width:2.3in;height:.85in;transform:rotate(-1deg)"><div class="lbl">Ticket · an adventure I want</div><div class="lines n2" style="margin-top:.05in"></div></div>
     <div class="polaroid" style="left:.5in;top:3.75in;width:1.8in;height:2.15in;transform:rotate(4deg)"><div class="ph">image · how we look together</div><div class="cap2"></div></div>
     <div class="sticky cream" style="right:.05in;top:3.8in;width:1.85in;height:1.45in;transform:rotate(-3deg)"><div class="lbl">a ritual I want</div><div class="lines n3" style="margin-top:.05in"></div></div>
     <div class="memo" style="left:2.5in;top:5in;width:1.2in;height:1in;transform:rotate(-2deg)">ribbon / swatch / dried flower</div>
     <div class="ribbon-h" style="position:absolute;left:-.3in;right:-.3in;bottom:.05in;transform:rotate(-1.5deg)"></div>
   </div></div>`, {tpl:'vision-L', fine:'Pinterest is allowed. Specifics are encouraged.'}) },
 { render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
   ${head({kicker:'Relationship Vision Board · part 2 of 2', title:'Words, Songs &amp; <i>Sensations</i>', sub:'The parts of the dream that don&rsquo;t photograph.'})}
   <div class="collage" style="height:2.4in;flex:none"><div class="polaroid" style="left:0;top:0;width:1.55in;height:2.2in;transform:rotate(-3deg)"><div class="ph">image</div><div class="cap2"></div></div><div class="polaroid" style="left:1.65in;top:.1in;width:1.55in;height:2.2in;transform:rotate(2deg)"><div class="ph">image</div><div class="cap2"></div></div><div class="polaroid" style="left:3.3in;top:0;width:1.45in;height:2.2in;transform:rotate(-1.5deg)"><div class="ph">image</div><div class="cap2"></div><div class="tape" style="left:.4in;top:-.1in;width:.6in"></div></div></div>
   ${renderBlock(COL(STACK([L('Our soundtrack: three songs that sound like us:',{tag:'Listen',n:3}),L('Scents &amp; textures of the home:',{tag:'Feel',n:3})]),STACK([L('Where we go: places, near and far:',{tag:'Travel',n:3}),L('Our small rituals: tea, walks, Sunday pancakes:',{tag:'Repeat',n:3})])))}
   ${renderBlock(L('The sentence that sums up what this vision is really about:',{tag:'The thesis',g:1}))}
   ${renderBlock(N('hand','if the board shows only what you’d <i>receive</i>, add one thing you’d <i>give</i> ♡'))}
 </div>`, {tpl:'vision-R', fine:'A vision board is a love letter in collage form.'}) } ] };

EX['day-in-life'] = { id:'day-in-life', no:3, title:'A Day in <i>Our Life</i>', sub:'A perfectly ordinary Saturday, drawn in tender detail.',
  rules:'Write in present tense, with sensory details: what you hear, smell, say. Include a small disagreement and how you handle it. Real days have weather.',
  blocks:[T(['Time','What we&rsquo;re doing','How it feels'],[['Morning'],['Late morning'],['Afternoon'],['Evening'],['Night'],['Late night']],{rl:true,cls:'xt',w:['1in','2.8in','']}),
    L('The tiny disagreement and how we resolve it:',{tag:'The weather',n:4}),
    L('One thing we do that no one else would understand:',{tag:'Our private joke',n:3}),
    L('Who does what? (Dishes, plans, money, mood-lifting)',{tag:'The labor',g:1}),
    N('hand','if your day only works with a servant, it’s not a partnership. it’s a fantasy.')],
  fine:'Love is mostly logistics wearing perfume.' };

EX['feel-love'] = { id:'feel-love', no:4, title:'How I Want to <i>Feel in Love</i>', sub:'Start with the feeling. The rest is just logistics.',
  rules:'Circle five feelings that matter most. Then work out, specifically, what creates each one: for you, and for them.',
  blocks:[RAW(`<div class="pills" style="gap:.06in;flex:none">${['Safe','Seen','Silly','Desired','Steady','Free','Challenged (kindly)','Calm','Chosen','Proud','Understood','Playful','Respected','Held','Inspired','Trusting','Adored','Equal'].map(x=>`<span class="pill" style="font-size:8pt;padding:.04in .12in">${x}</span>`).join('')}</div>`),
    T(['Feeling','What a partner does to create it','What I do to create it for them'],4,{cls:'xt',w:['1in','2.2in','']}),
    L('A moment from my past when I felt this way, with anyone:',{tag:'Proof of concept',n:4}),
    L('A feeling I&rsquo;ve confused with love in the past:',{tag:'Imposter',n:3}),
    L('The sentence I want to be able to say a year from now: &ldquo;With you, I feel…&rdquo;',{tag:'Fill in',g:1})],
  fine:'Anxiety is not a love language. Neither is adrenaline.' };

EX['shared-values'] = { id:'shared-values', no:5, title:'Shared <i>Values</i>', sub:'What we protect, what we build.',
  rules:'Circle your top five values. Rank them. Then define each in behavior. &ldquo;Honesty&rdquo; means different things to different people.',
  blocks:[RAW(`<div class="pills" style="gap:.05in;flex:none">${['Honesty','Loyalty','Curiosity','Faith / spirituality','Family','Ambition','Adventure','Stability','Humor','Generosity','Independence','Growth','Community','Creativity','Health','Justice','Tradition','Play'].map(x=>`<span class="pill" style="font-size:7.5pt">${x}</span>`).join('')}</div>`),
    T(['#','My value','What it looks like in daily life','Where I&rsquo;m flexible'],[['1'],['2'],['3'],['4'],['5']],{cls:'xt',w:['.3in','1in','2.5in','']}),
    COL(L('Where I need alignment to feel at home:',{tag:'Must match',n:4}),L('Where we can differ and still thrive:',{tag:'Can vary',n:4})),
    L('A conversation I want to have about values early, instead of late:',{tag:'Say it early',g:1})],
  fine:'Shared values are the plumbing. Shared hobbies are the wallpaper.' };

EX['home-create'] = { id:'home-create', no:6, title:'The Home <i>We Create</i>', sub:'Sketch it. Furnish it with feelings.',
  rules:'Draw a floor plan on the dot grid: rooms, windows, the chair you fight about. Then fill in the questions the pictures can&rsquo;t answer.',
  blocks:[RAW(`<div class="lines dots" style="flex:none;height:3.1in;border:.75pt solid var(--gold);background-color:var(--paper)"></div>`),
    COL(STACK([L('What&rsquo;s on our walls?',{tag:'Look',n:2}),L('Who cooks, and what&rsquo;s the signature dish?',{tag:'Taste',n:2})]),STACK([L('Where do we argue (the table, the car)?',{tag:'Conflict',n:2}),L('Where do we make up?',{tag:'Repair',n:2})])),
    L('Describe the smell, the light and the sound of arriving home to each other:',{tag:'Sensory',g:1})],
  fine:'Home is a feeling with a mailing address.' };

EX['fantasy-compat'] = { id:'fantasy-compat', no:7, title:'Fantasy <i>vs. Compatibility</i>', sub:'Translate the movie into a Tuesday.',
  rules:'In the left column, write a romantic fantasy. In the right, translate it into the daily behavior and compatibility it would require. Example provided.',
  blocks:[T(['The fantasy','The Tuesday translation'],[['<span class="hand sm">&ldquo;They complete me.&rdquo;</span>','<span class="hand sm">We each have full lives and overlap deeply; I stay a whole person.</span>'],['<span class="hand sm">&ldquo;We never fight.&rdquo;</span>','<span class="hand sm">We fight fairly, repair fast, and don&rsquo;t keep score.</span>'],[''],[''],['']],{cls:'xt',w:['2.2in','']}),
    L('The fantasy I need to retire, and what I will replace it with:',{tag:'Retire it',n:4}),
    L('The fantasy that is really a <b>value</b> in a party dress:',{tag:'Keep it',n:3}),
    SL('My relationship with fantasy right now','head in the clouds','boots on the ground'),
    L('What compatibility would look like for this partner and me:',{tag:'Honest forecast',g:1})],
  fine:'Fantasy is the trailer. Compatibility is the film.' };

EX['letter-future'] = { id:'letter-future', no:8, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 08 · The Dream', title:'Letter to My <i>Future Lover</i>', sub:'Write it before you meet them. Seal it. Open it later.', size:'sm'})}
  <div class="letter" style="flex:1;min-height:0;padding:.18in .24in">
    <div class="fx" style="justify-content:space-between;flex:none"><span class="hand">Dear ______________,</span><span class="hand sm" style="color:var(--gold)">date: ______________</span></div>
    <div class="lines" style="flex:1;margin-top:.03in"></div>
    <div class="fx" style="justify-content:space-between;align-items:flex-end;flex:none;margin-top:.04in"><span class="hand">P.S. _______________________</span><span style="width:.7in">${A.waxSeal('FTHR').replace('<svg','<svg width="60" height="60"')}</span></div>
  </div>
  <div class="note-hand" style="flex:none">start with what you want them to know about how you love, then what you hope for, then a promise ♡</div>
</div>`, {tpl:'letter-future', fine:'Mail it to the future. Postage is hope.'}) };

EX['contribution'] = { id:'contribution', no:9, title:'What I Will <i>Contribute</i>', sub:'A partnership is a verb. Here is mine.',
  rules:'Write what you&rsquo;ll bring, how you&rsquo;ll show it, and what you still need to learn. Be specific. Adjectives get no credit.',
  blocks:[T(['I will bring…','How I&rsquo;ll show it','What I&rsquo;m still learning'],[['Emotional steadiness'],['Practical help'],['Play &amp; joy'],['Honesty &amp; repair'],['Financial responsibility'],['Support for their dreams']],{rl:true,cls:'tall',w:['1.2in','2in','']}),
    L('The thing I&rsquo;m most proud to offer a partner:',{tag:'Pride',n:2}),
    L('A thing I need to practice before I can offer it:',{tag:'Practice',n:2}),
    RAW(closeStrip('What I learned about what I want, and what I offer, in this section:',4))],
  fine:'Contribute early. Compound daily.' };

/* ============================ SECTION V — WRITTEN IN THE STARS ============================ */
D.V = {
  essayTitle:'Poetry with a vocabulary',
  essay:['People have drawn lines between random lights for thousands of years and called them stories. That is the most romantic thing about the night sky: not that it <i>knows</i> us, but that we keep trying to read ourselves in it. Astrology gives us a vocabulary for the questions we&rsquo;re too shy to ask outright: <i>How do you handle conflict? What makes you feel loved? Are you a talk-it-out or a take-a-walk person?</i>',
         'Treat it like poetry, not a prophecy: a symbolic framework for reflection and conversation, not a prediction. It is not scientifically validated as a measure of compatibility, and no sign, planet or placement is &ldquo;good&rdquo; or &ldquo;bad&rdquo; for love. Use it if it delights you. Skip it if it doesn&rsquo;t. Either way, keep your eyes on behavior.'],
  quote:'The stars don&rsquo;t choose for you. They just give you something poetic to say instead of &ldquo;I&rsquo;m scared.&rdquo;',
  edu:'<b>Please read:</b> astrology is an optional symbolic tool. It is not a scientifically validated way to assess personality, compatibility or relationship outcomes, and it should never replace honest conversation, observed behavior or professional advice. No zodiac sign or placement is inherently incompatible, toxic or undesirable.',
  eduLabel:'A note on astrology', review:true,
  fine:'Mercury is always retrograde somewhere in your group chat.',
  closing:{ title:'Under <i>Open Sky</i>', sub:'Close the book. Look up. Then write.', intro:'Draw the current moon in the circle and write one intention that has nothing to do with another person.',
    blocks:[RAW(`<div style="display:flex;justify-content:space-between;flex:none;padding:0 .1in">${[0,1,2,3,4,5,6,7].map(k=>`<div class="ctr"><svg viewBox="0 0 40 40" style="width:.46in;height:.46in"><circle cx="20" cy="20" r="17" fill="#FDF9F1" stroke="#B69860" stroke-width="1.2"/>${k===0?'':k===4?'<circle cx="20" cy="20" r="17" fill="#30232A" fill-opacity=".92"/>':`<path d="M20 3A17 17 0 0 ${k<4?1:0} 20 37 ${k===2||k===6?`L20 3`:`A${k===1||k===7?8:8} 17 0 0 ${k<4?0:1} 20 3`}Z" fill="#30232A" fill-opacity=".85"/>`}</svg><div class="cap" style="font-size:4.8pt;letter-spacing:.05em;margin-top:.02in">${['New','Waxing','First Q.','Gibbous','Full','Gibbous','Last Q.','Waning'][k]}</div></div>`).join('')}</div>`),
      L('What this symbolic language helped me say that I couldn&rsquo;t say plainly:',{tag:'Poetry',g:1}),L('What I know about myself regardless of any chart:',{tag:'Self-knowledge',g:1}),L('A question I will ask a partner in plain words instead of astrological ones:',{tag:'Plain words',n:3}),L('A new moon intention:',{tag:'Intention',n:3})] }
};

EX['cosmic-blueprint'] = { id:'cosmic-blueprint', no:1, title:'My Cosmic <i>Blueprint</i>', sub:'Your birth chart, in your own hand.',
  rules:'Use any free birth chart calculator. You&rsquo;ll need your date, <b>time</b> and place of birth. Fill in your placements. Not sure of the time? Leave Rising and the 7th house blank. That&rsquo;s fine.',
  blocks:[RAW(`<div class="wheel" style="flex:none">${A.wheel().replace('<svg','<svg style="width:3.3in;height:3.3in"')}</div>`),
    T(['Placement','Sign','House','A word that resonates (or doesn&rsquo;t)'],[['Sun'],['Moon'],['Rising'],['Mercury'],['Venus'],['Mars'],['Saturn'],['7th house cusp']],{rl:true,cls:'',w:['1.1in','.8in','.55in','']}),
    N('hand','your chart is a poem about you, not a verdict on you ✦')],
  fine:'Born under a sign. Becoming under your own.' };

EX['big-three'] = { id:'big-three', no:2, title:'Understanding the <i>Big Three</i>', sub:'Sun, Moon and Rising: the three-part portrait.',
  rules:'Read the symbolism, then ask: does it ring true, partly true, or not at all? You are the authority on you.',
  blocks:[RAW(`<div class="big3">${[['i-sun','Sun','Core identity, vitality, what lights you up'],['i-moon','Moon','Emotional needs, what soothes you, your inner weather'],['i-rising','Rising','The doorway: first impressions, social style, how you arrive']].map(([i,t,d])=>`<div class="b"><svg viewBox="0 0 100 100" style="color:var(--merlot)"><use href="#${i}"/></svg><div class="h2">${t}</div><div class="body sm" style="font-size:9.6pt;margin-top:.03in">${d}</div></div>`).join('')}</div>`),
    N('edu','In astrology, the <b>Sun</b> sign is the one you know from the newspaper; the <b>Moon</b> sign (needing your birth date and time) is said to speak to emotional needs; the <b>Rising</b> or Ascendant sign (needing birth time and place) is the face you show the world. This is symbolic language, not an assessment.',{review:true}),
    T(['','Sun','Moon','Rising'],[['My sign'],['What resonates'],['What doesn&rsquo;t'],['How it shows up when I date']],{rl:true,cls:'xt',w:['1.1in','','','']}),
    L('What do my Big Three say about how I come across, versus how I actually feel?',{tag:'Inside / outside',g:1}),
    L('A question about a partner&rsquo;s Big Three I&rsquo;d ask out of curiosity, not judgment:',{tag:'Curious',n:2})],
  fine:'The Sun is how you shine. The Moon is how you stay warm.' };

const planetPage = (id,no,title,sub,sym,def,tableRows,prompts) => ({ id,no,title,sub,
  rules:'Read the symbolism, then answer from your own experience. If your chart placement doesn&rsquo;t fit, trust your experience over the chart.',
  blocks:[RAW(`<div class="fx" style="gap:.14in;align-items:center;flex:none"><div style="font:400 38pt/1 'Cormorant Garamond',serif;color:var(--gold);width:.6in;text-align:center">${sym}</div>${renderBlock(N('edu',def,{review:true,label:'Symbolically speaking'}))}</div>`),
    F(['My sign',1],['Their sign (if known)',1]),
    T(tableRows.cols,tableRows.rows,{rl:true,cls:'xt',w:tableRows.w}),
    ...prompts],
  fine:tableRows.fine });
EX['mercury'] = planetPage('mercury',3,'Mercury &amp; <i>Communication</i>','How we think, talk and process.','☿','<b>Mercury</b> symbolizes the mind: how we gather information, speak, text and make sense of things. Think of it as your conversational operating style.',{cols:['When…','I tend to…','I wish I could…'],rows:[['I&rsquo;m excited'],['I&rsquo;m worried'],['I&rsquo;m misunderstood'],['I need to say something hard']],w:['1.3in','',''],fine:'The message sent is not always the message received.'},[CK('I tend to process by…',['Talking it out right away','Taking time alone first','Writing it down','Asking questions','Thinking in pictures, not words'],{two:true}),L('What I need from a partner when we communicate:',{tag:'Need',n:3}),L('Three questions about communication I&rsquo;ll ask a date, in plain words:',{tag:'Ask',g:1})]);
EX['venus'] = planetPage('venus',4,'Venus &amp; <i>Affection</i>','What we find beautiful, and how we give and get love.','♀','<b>Venus</b> symbolizes values, affection, beauty and what we find pleasurable. It&rsquo;s a poetic way to talk about how you like to love and be loved.',{cols:['Affection','I love it when…','I show it by…'],rows:[['Words'],['Time together'],['Touch &amp; acts of care'],['Gifts &amp; surprises']],w:['1.3in','',''],fine:'Venus is not about being easy to love. It&rsquo;s about knowing how.'},[L('The most loved I&rsquo;ve ever felt looked like:',{tag:'Memory',n:3}),L('A way I show love that people may not recognize:',{tag:'Hidden dialect',n:3}),L('What I would like to tell a partner about how to love me well:',{tag:'The manual',g:1})]);
EX['mars'] = planetPage('mars',5,'Mars &amp; <i>Conflict</i>','Drive, desire, anger and how we fight.','♂','<b>Mars</b> symbolizes drive, assertion, desire and how we handle anger and conflict. It&rsquo;s a way to talk about energy, not a verdict on temperament.',{cols:['In conflict…','I usually…','I&rsquo;d like to…'],rows:[['I feel angry'],['I feel hurt'],['We disagree'],['We make up']],w:['1.3in','',''],fine:'There are many ways to fight. The best one is fair.'},[CK('When I&rsquo;m upset, I need…',['Space first','To talk right now','Reassurance','Physical comfort','To solve it together','A plan for later'],{two:true}),L('What a healthy repair looks like to me:',{tag:'Repair',n:2}),L('A conflict habit I&rsquo;m changing, with or without a chart:',{tag:'Change',g:1})]);
EX['mars'].blocks.splice(2,0,N('imp','Anger is not abuse and conflict is not danger. But no chart, element or sign excuses name-calling, threats, intimidation or control. Behavior is behavior.',{label:'Behavior over symbolism'}));

EX['elements'] = { id:'elements', no:6, title:'The Four <i>Elements</i>', sub:'Fire, Earth, Air, Water: four moods of the zodiac.',
  rules:'In astrology each sign belongs to an element. These are poetic styles, not strengths and weaknesses. Tally your placements and notice what draws you.',
  blocks:[RAW(`<div class="elem">${[['Fire','Aries · Leo · Sagittarius','Warm, spontaneous, expressive','#B92B42'],['Earth','Taurus · Virgo · Capricorn','Grounded, sensory, practical','#B69860'],['Air','Gemini · Libra · Aquarius','Curious, social, conceptual','#671D35'],['Water','Cancer · Scorpio · Pisces','Intuitive, feeling-led, absorbing','#30232A']].map(([e,s,d,c])=>`<div class="e"><div class="h3" style="color:${c}">${e}</div><div class="cap" style="margin:.02in 0">${s}</div><div class="body sm" style="font-size:9.8pt">${d}</div><div class="lines n2" style="margin-top:.04in"></div></div>`).join('')}</div>`),
    T(['Placement','Sun','Moon','Rising','Venus','Mars'],[['My element'],['Their element']],{rl:true,cls:'tall'}),
    L('The element I am most attracted to, and why I think so:',{tag:'Magnet',n:3}),
    L('A way a different element could stretch me, kindly:',{tag:'Stretch',n:3}),
    L('A time I used a sign or element to stereotype someone, and what I&rsquo;d say now:',{tag:'Catch it',g:1}),
    N('imp','Elements describe styles, not worth. No element is more compatible, healthier or more lovable than another.',{label:'Reminder'})],
  fine:'Fire needs air. Water needs banks. Everyone needs a hug.' };

EX['cosmic-chart'] = { id:'cosmic-chart', no:7, title:'Cosmic Compatibility <i>Comparison Chart</i>', size:'xs', sub:'Two charts, side by side. A conversation, not a score.',
  rules:'Fill in your placements and theirs. In the third column, note where you <b>echo</b> (same sign or element) or <b>contrast</b>. In the last, write a question this opens. There are no right or wrong combinations.',
  blocks:[F(['Me',1],['Them',1]),
    T(['Placement','Me','Them','Echo / contrast','A conversation this opens'],[['Sun'],['Moon'],['Rising'],['Mercury'],['Venus'],['Mars'],['Saturn'],['7th house']],{rl:true,cls:'cmp',w:['.9in','.7in','.7in','1in','']}),
    COL(L('Where our symbols echo, and where they meet:',{tag:'Echoes',n:3}),L('Where they contrast, and what I might learn:',{tag:'Contrasts',n:3})),
    L('What this chart <b>cannot</b> tell me, and how I&rsquo;ll find out the real answer:',{tag:'The limits',g:1}),
    N('edu','Reminder: there are no &ldquo;bad&rdquo; or &ldquo;incompatible&rdquo; combinations. Astrology is a symbolic framework for reflection. Behavior, communication and shared values tell you far more.',{label:'Please remember',review:true})],
  fine:'Charts compare. Choices decide.' };

EX['beyond-chart'] = { id:'beyond-chart', no:8, title:'Beyond the Birth Chart', pages:[
 { title:'Saturn &amp; the <i>Seventh House</i>', kick:'Exercise 08 · Beyond the Birth Chart · part 1 of 2', sub:'The planet of lessons and the house of partnership.',
   blocks:[RAW(`<div class="glos">${[['♄','Saturn','Symbolically: responsibility, structure, time, boundaries and the lessons we repeat until we learn them. Often called the &ldquo;teacher.&rdquo; Neither a punishment nor a prediction.'],['VII','The Seventh House','Symbolically: partnership: committed one-on-one relationships. The cusp is called the Descendant, said to describe what we seek in a partner and what we project outward.'],['☉','Sun','Core identity.'],['☽','Moon','Emotional needs.'],['↑','Rising','First impression.'],['☿','Mercury','Communication.'],['♀','Venus','Affection &amp; values.'],['♂','Mars','Drive &amp; conflict.']].map(([g,t,d])=>`<div class="g">${g}</div><div><div class="t">${t}</div><div class="d">${d}</div></div>`).join('')}</div>`),
   N('edu','These are traditional symbolic meanings, not facts about you or a partner. Astrology cannot reliably predict relationship success; use it as poetry. Content to be reviewed by a qualified astrologer for tradition accuracy.',{label:'Glossary · for reflection only',review:true}),
   F(['My Saturn sign',1],['My 7th house sign',1]),
   L('A &ldquo;Saturn lesson&rdquo; (a recurring theme) in my love life:',{tag:'Teacher',n:3}),
   L('What the Seventh House symbolism suggests I seek, and what I truly seek in plain language:',{tag:'Partnership',g:1})],
   fine:'Saturn teaches slowly so you’ll remember.' },
 { title:'Beyond the <i>Birth Chart</i>', kick:'Beyond the Birth Chart · part 2 of 2', sub:'What the stars can&rsquo;t tell you.',
   blocks:[N('rules','If the chart says one thing and a person&rsquo;s behavior says another, <b>believe the behavior</b>. Complete the sentences below. They&rsquo;re the real compatibility reading.',{label:'The Real Reading'}),
   CK('I use astrology as…',['A conversation starter','A mirror','A fun ritual','A way to avoid saying what I mean','An excuse to stay (or go)','A language for my feelings'],{two:true}),
   L('If a chart says &ldquo;compatible&rdquo; but their actions show disrespect, I will…',{tag:'Trust',n:3}),
   L('If a chart says &ldquo;challenging&rdquo; but their actions show care and consistency, I will…',{tag:'Trust',n:3}),
   L('Three questions no chart can answer, that I&rsquo;ll ask a partner directly:',{tag:'The real questions',n:4}),
   L('What I can do without any chart or horoscope to feel grounded in love:',{tag:'Ground',g:1}),
   RAW(`<div class="ctr" style="flex:none">${A.use('i-star','ico g')} ${A.use('i-moon','ico g')} ${A.use('i-star','ico g')}</div>`)],
   fine:'Charts can inspire. Only choices can love.' } ] };

/* ============================ SECTION VI — THE PLAYING FIELD ============================ */
D.VI = {
  essayTitle:'Know what you&rsquo;re playing for',
  essay:['Dating is a game only if everyone agrees on the rules, and nobody ever does. We swipe like we&rsquo;re shuffling. We text like we&rsquo;re bluffing. We perform ourselves, in our best lighting, for strangers who are doing the same thing back. And somewhere in the middle we forget the point: to find out whether another person is someone we want to know.',
         'Playing intentionally doesn&rsquo;t mean playing cold. It means knowing what you&rsquo;re playing for, saying it out loud, and leaving the table when the game is no longer the one you agreed to. It means authenticity as strategy: showing up as yourself and letting the right people recognize you.'],
  quote:'Play, yes. But know what you are playing for.',
  edu:'<b>Chemistry</b> is the spark: attraction, nerves, butterflies. <b>Compatibility</b> is the fit: values, communication, lifestyle, how you treat each other under stress. They can coexist, and sometimes they don&rsquo;t. This section helps you notice each, set your intentions, and look after your safety while you play.',
  fine:'Rules of play subject to change without notice. Self-respect isn’t.',
  closing:{ title:'', blocks:[] }
};
EX['dating-intentions'] = { id:'dating-intentions', no:1, title:'Dating <i>Intentions</i>', sub:'Why are you at this table?',
  rules:'Tick what you want from dating right now, then say it in one sentence. Honest intentions make better dates than clever ones.',
  blocks:[CK('Right now I&rsquo;m dating for…',['Connection and conversation','Companionship','Fun and flirtation','A serious relationship','Marriage / long-term partnership','Learning what I want','Healing, carefully','Not sure yet, and that&rsquo;s honest'],{two:true,round:true}),
    SL('The pace I want','slow &amp; savoring','sweeping'),SL('The structure I want','casual / open','exclusive / committed'),
    L('My intention, in one sentence I could say on a first date:',{tag:'Say it',n:2}),
    L('What I&rsquo;m not available for right now:',{tag:'Closed',n:3}),
    L('What I will do if my intentions change, and how I&rsquo;ll tell the person I&rsquo;m dating:',{tag:'Update',g:1})],
  fine:'You are allowed to want different things at different times. Say so.' };
EX['readiness'] = { id:'readiness', no:2, title:'Dating Readiness <i>Checklist</i>', sub:'Ready enough is ready.',
  rules:'Tick what&rsquo;s true. No score required. Three or more unticked in one category is just a kind note to yourself.',
  blocks:[CK('Practical',['I have the time and energy to date','I have friends and a life outside of dating','I know how to stay safe (see page 95)','I can handle logistics: transport, budget, plans']),
    CK('Emotional',['I can tolerate uncertainty for a few weeks','I&rsquo;m not dating to avoid grief or silence','I can feel disappointed without making it a verdict on me','I can say no, and hear it']),
    CK('Relational',['I know what I want in the next 3 months','I can state a boundary kindly','I&rsquo;m curious, not just evaluating','I can be honest if I&rsquo;m not feeling it']),
    HG(['Ready, in my body','Ready, in my life','Ready, in my heart']),
    L('What I&rsquo;d like to prepare before I swipe, text or say yes again:',{tag:'Prep',g:1})],
  fine:'Ready is not the same as perfect. It’s the same as willing.' };

const bingoCells = ['Said what I wanted without hedging','Asked the question I was nervous to ask','Noticed a green flag in real time','Held a boundary, kindly','Felt a feeling without acting on it','Let a silence be okay','Told someone how I actually feel','Asked for clarity on intentions','Said no without over-explaining','Admitted I was wrong','Went on a date with curiosity, not pressure','Chose myself over a mixed signal','Let someone do something kind for me','Shared a vulnerable story','Gave honest feedback gently','Ended something clearly and kindly'];
EX['bingo'] = { id:'bingo', no:3, render:(n)=>chrome(n, `<div class="pg" style="gap:.1in">
  ${head({kicker:'Exercise 03 · The Playing Field', title:'Dating <i>Bingo</i>', sub:'Mark a square when you&rsquo;ve done it, not just thought about it.', size:'sm'})}
  <div class="bingo">${bingoCells.map((c,i)=>`<div class="cell"><span class="n">${String(i+1).padStart(2,'0')}</span>${A.use('i-heart','')}<span>${c}</span></div>`).join('')}</div>
  <div class="cols3" style="flex:none;gap:.1in">${[['Any row','Treat yourself to something small'],['Any column','Tell a friend about your win'],['Four corners / full board','Celebrate: a real one']].map(([a,b])=>`<div class="box blush ctr" style="padding:.06in"><span class="lbl">${a}</span><div class="body sm" style="font-size:9.6pt;margin-top:.02in">${b}</div></div>`).join('')}</div>
  <div class="fx" style="gap:.2in;align-items:center;flex:none"><div class="field" style="flex:1"><span class="lbl">Date started</span><span class="ln"></span></div><div class="field" style="flex:1"><span class="lbl">Bingo!</span><span class="ln"></span></div><div class="sticker red" style="--r:-5deg;width:.7in;height:.7in;padding:.07in;font-size:4.8pt">${A.use('i-star','')}Bingo!</div></div>
</div>`, {tpl:'bingo', fine:'Bingo isn’t about winning a person. It’s about practicing a self.'}) };
EX['audition-reversal'] = { id:'audition-reversal', no:4, title:'The Audition <i>Reversal</i>', sub:'Stop performing. Start observing.',
  rules:'Dating isn&rsquo;t a casting call where you hope to be chosen. It&rsquo;s a mutual conversation. Use this after any date or message exchange.',
  blocks:[CK('Where did I audition? (Tick honestly)',['Laughed at a joke I didn&rsquo;t find funny','Agreed with something I don&rsquo;t believe','Hid a preference to seem easygoing','Over-explained myself','Downplayed my ambition','Pretended not to care']),
    T(['The question I was quietly asking','What I actually observed'],[['Do they ask about me?'],['Do they do what they say?'],['How do they treat others?'],['Can I be myself here?']],{cls:'xt',w:['2.4in','']}),
    HG([['Felt like myself'],['Felt curious'],['Felt respected']]),
    L('Where I will interview, not audition, on the next date:',{tag:'The reversal',n:3}),
    L('A question I will ask just for the fun of it:',{tag:'Play',g:1})],
  fine:'The right table already has your seat.' };

const qcard = (suit,lvl,qs)=>`<div class="card ${suit==='spade'||suit==='club'?'black':''}" style="padding:.1in .18in .08in .26in"><div class="corner tl" style="font-size:9pt">${lvl[0]}${A.use('i-'+suit,'')}</div><div class="lbl" style="color:var(--lipstick)">${lvl}</div><div class="col" style="gap:.05in;margin-top:.04in">${qs.map(q=>`<div class="fx" style="gap:.07in;align-items:flex-start">${cb()}<span class="body sm" style="font-size:9.8pt;line-height:1.2">${q}</span></div>`).join('')}</div></div>`;
EX['starters'] = { id:'starters', no:5, title:'Conversation <i>Starters</i>', sub:'Three levels. Play your hand slowly.',
  rules:'Tick off the questions you&rsquo;ve tried; jot the answers you want to remember. Match the level to the moment.',
  blocks:[RAW(`<div style="display:flex;flex-direction:column;gap:.1in;flex:none">${[qcard('diamond','Light',['What&rsquo;s the best meal you&rsquo;ve had this year?','What are you unreasonably good at?','What&rsquo;s a small thing that always makes your day better?']),qcard('heart','Deeper',['What&rsquo;s something you&rsquo;ve changed your mind about?','What did your family teach you about love, for better or worse?','What&rsquo;s a risk you&rsquo;re glad you took?']),qcard('spade','Real',['What does feeling cared for look like for you?','What do you need when you&rsquo;re stressed that you rarely ask for?','What are you looking for right now, and how will I know if we&rsquo;re on the same page?'])].join('')}</div>`),
    L('Answers worth remembering (and who gave them):',{tag:'Notes',g:1}),
    L('My own question that always lands:',{tag:'My signature',n:2})],
  fine:'Questions are the most romantic punctuation.' };
EX['chem-compat'] = { id:'chem-compat', no:6, title:'Chemistry <i>vs. Compatibility</i>', sub:'One makes you dizzy. The other makes you steady.',
  rules:'After a few dates, assess both. They&rsquo;re not opposites; they&rsquo;re different questions. Ratings describe <b>your experience</b>.',
  blocks:[RAW(`<div style="display:flex;justify-content:center;flex:none"><svg viewBox="0 0 320 130" style="width:3.4in"><circle cx="115" cy="65" r="58" fill="#EAB0C0" fill-opacity=".5" stroke="#671D35"/><circle cx="205" cy="65" r="58" fill="#B69860" fill-opacity=".3" stroke="#671D35"/><text x="75" y="52" font-family="Bodoni Moda,serif" font-style="italic" font-size="13" fill="#671D35" text-anchor="middle">chemistry</text><text x="75" y="68" font-family="Libre Baskerville,serif" font-size="6" fill="#30232A" text-anchor="middle">spark · nerves</text><text x="75" y="78" font-family="Libre Baskerville,serif" font-size="6" fill="#30232A" text-anchor="middle">desire</text><text x="245" y="52" font-family="Bodoni Moda,serif" font-style="italic" font-size="13" fill="#671D35" text-anchor="middle">compatibility</text><text x="245" y="68" font-family="Libre Baskerville,serif" font-size="6" fill="#30232A" text-anchor="middle">values · habits</text><text x="245" y="78" font-family="Libre Baskerville,serif" font-size="6" fill="#30232A" text-anchor="middle">communication</text><text x="160" y="68" font-family="Libre Baskerville,serif" font-weight="700" font-size="7" letter-spacing="1.5" fill="#B92B42" text-anchor="middle">☺ THE DREAM</text></svg></div>`),
    T(['Person (alias)','Chemistry','Compatibility','What I notice'],5,{cls:'tall',w:['1.2in','1in','1in','']}),
    L('When chemistry is loud, what does it drown out for me?',{tag:'Noise',n:3}),
    L('When compatibility is quiet, what might I be mistaking for boredom?',{tag:'Calm',n:3}),
    L('What I will do if I have only one of the two:',{tag:'The plan',g:1})],
  fine:'Butterflies are a feeling. Compatibility is a pattern.' };

EX['safety-plan'] = { id:'safety-plan', no:7, title:'Dating Safety <i>Plan</i>', sub:'Preparation, not paranoia.',
  rules:'Tick what you commit to for every first meeting. This page is about preparedness. If anything ever goes wrong, it is never your fault.',
  blocks:[CK('Before a date',['Tell a trusted friend who, when and where','Meet in a public place for the first few dates','Arrange my own transport there and home','Video-chat first and verify photos match','Share my live location with a friend (optional)','Decide in advance how I&rsquo;ll leave if I&rsquo;m uncomfortable'],{}),
    CK('During',['Keep my drink and belongings in sight','Check in by text at an agreed time','Limit alcohol so I can read the room','Trust discomfort. I can leave without explaining'],{}),
    T(['Safety contact','Phone','Check-in code word'],[[''],['']],{}),
    RAW(`<div class="frow" style="flex:none"><div class="field"><span class="lbl">Local emergency number</span><span class="ln"></span></div><div class="field"><span class="lbl">A person I can call at 2 a.m.</span><span class="ln"></span></div></div>`),
    L('What I will say to leave early, kindly or firmly:',{tag:'The exit line',n:2}),
    N('imp','If you feel unsafe, leave and contact local emergency services or a trusted person. [Insert vetted regional hotlines and resources before print.] This page is general guidance, not professional safety advice.',{label:'Support resources',review:true}),
    L('Other protections that matter to me:',{tag:'Mine',g:1})],
  fine:'Safety is not a mood killer. It’s a mood protector.', review:true };

EX['without-losing'] = { id:'without-losing', no:8, title:'Dating Without <i>Losing Myself</i>', sub:'Stay in the story of your own life.',
  rules:'Tick what you&rsquo;ve noticed yourself doing. Then name your anchors, the things you keep doing no matter who&rsquo;s around.',
  blocks:[CK('When I&rsquo;m into someone, I tend to…',['Drop my plans to be available','Change my style, opinions or hobbies','See friends less','Let go of my routines (sleep, movement, therapy, creativity)','Tell myself my needs are &ldquo;too much&rdquo;','Wait for their texts before I live my day',{t:'other:'}],{}),
    T(['My anchors (what I keep no matter what)','Why it matters','How I protect it'],[[''],[''],[''],['']],{cls:'tall',w:['2in','1.6in','']}),
    L('The first signal that I&rsquo;m starting to disappear:',{tag:'Early warning',n:3}),
    L('What I will say to myself, and to them, to stay present:',{tag:'The reset',n:3}),
    RAW(closeStrip('What I learned about playing this game without losing myself:',4))],
  fine:'The right person fits your life; they don’t replace it.' };

module.exports = { EX, D };
