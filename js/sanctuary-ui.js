/* sanctuary-ui.js — the four-tab bar, the ritual deck, the journal shelf and the
   record-sleeve art. It only arranges what the other scripts already draw: no
   new data, no new writes, no schema. Loaded before boot.js. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  document.body.classList.add('sx');

  /* ---------- optional companion (this device only; off by default) ---------- */
  const PETS = { '':'None', cat:'Black cat', bunny:'Bunny', fox:'Fox', moth:'Moth', deer:'Deer', owl:'Owl' };
  function companion(){ try { const k = localStorage.getItem('sx_companion') || ''; return PETS[k] ? k : ''; } catch(e){ return ''; } }
  /* Ritual cards show a companion from the start (the cat) unless the person picks None. */
  function cardPet(){ try { if (localStorage.getItem('sx_companion') === null) return 'cat'; } catch(e){ return 'cat'; } return companion(); }
  function petImg(cls){ const k = companion(); return k ? `<img class="${cls}" src="img/sanctuary/${k}.webp" alt="">` : ''; }

  /* ---------- album art for a subliminal that has no cover of its own ---------- */
  const SUN = '<circle cx="50" cy="62" r="20" fill="#E9BB77"/><path d="M50 30V18M27 40l-8-9M73 40l8-9M20 60H8M80 60h12" stroke="#E9BB77" stroke-width="3" stroke-linecap="round"/><path d="M0 74q18-12 34-2q18-14 36 0q16-8 30 2v26H0z" fill="#B8CABB"/>';
  const ART = [
    ['#FFF3DD', SUN],
    ['#B8CABB', '<path d="M66 16a14 14 0 1 0 16 20a17 17 0 0 1-16-20z" fill="#E9BB77"/><path d="M0 62c22-34 52-30 50-8c-10-9-20-2-14 8c14 14 40-12 64 0v38H0z" fill="#FFF3DD"/><path d="M0 80q28-16 52 0t48-4v24H0z" fill="#6F608A"/>'],
    ['#6F608A', '<g stroke="#B8CABB" stroke-width="4" fill="none"><path d="M32 100V46M62 100V30M80 100V60"/></g><g fill="#FFF3DD"><circle cx="32" cy="40" r="12"/><circle cx="62" cy="25" r="14"/><circle cx="80" cy="56" r="9"/></g><g fill="#E9BB77"><circle cx="32" cy="40" r="4"/><circle cx="62" cy="25" r="5"/><circle cx="80" cy="56" r="3"/></g>'],
    ['#DCCEF5', SUN],
  ];
  window.sxCoverArt = function(id){
    let n = 0; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    const [bg, art] = ART[n % ART.length];
    return `<svg class="sx-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${art}</svg>${petImg('sx-art-pet')}`;
  };
  window.sxFilterLibrary = function(){
    const q = ($('sxSearch').value || '').trim().toLowerCase();
    let shown = 0, tiles = document.querySelectorAll('#myLibraryList .sx-tile');
    tiles.forEach(t => { const hit = t.querySelector('.lib-title-text').textContent.toLowerCase().includes(q); t.classList.toggle('sx-hidden', !hit); if (hit) shown++; });
    $('sxNoMatch').hidden = !(tiles.length && !shown);
  };
  /* a menu near the foot of the screen opens upwards instead of under the tab bar */
  document.addEventListener('toggle', e => {
    const d = e.target;
    if (!d.classList || !d.classList.contains('sx-more') || !d.open) return;
    d.classList.remove('sx-up');
    if (d.querySelector('.lib-actions').getBoundingClientRect().bottom > innerHeight - 80) d.classList.add('sx-up');
  }, true);
  /* the overflow menu closes on choice, outside tap or Escape */
  document.addEventListener('click', e => {
    document.querySelectorAll('.sx-more[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.lib-actions button')) d.open = false; });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.sx-more[open]').forEach(d => { d.open = false; d.querySelector('summary').focus(); });
  });

  /* ---------- bottom tabs ---------- */
  const ICON = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const TABS = [
    ['rituals','Rituals', () => showRitualsPage('habits'), '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'],
    ['journal','Journals', () => showJournalPage(), '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>'],
    ['evidence','Evidence', () => showEvidencePage(), '<path d="M5 11a7 6 0 0 1 9-5l3-2v4a6 6 0 0 1 2 3h2v4h-2l-2 2v3h-3v-2h-4v2H7v-3a6 6 0 0 1-2-6z"/><path d="M9 9h4"/>'],
    ['library','Subliminals', () => showLibraryPage(), '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>'],
  ];
  const bar = el('<div class="sx-tabbar" role="navigation" aria-label="Main"></div>');
  TABS.forEach(([view, label, go, icon]) => {
    const b = el(`<button type="button" data-view="${view}">${ICON(icon)}<span>${label}</span></button>`);
    b.onclick = () => { if (typeof closeMobileNav === 'function') closeMobileNav(); go(); };
    bar.appendChild(b);
  });
  document.body.appendChild(bar);
  const APP_VIEWS = ['today','library','rituals','journal','evidence','profile','mandala'];
  function paintTabs(){
    const view = document.body.getAttribute('data-view');
    document.body.classList.toggle('sx-tabs', typeof currentUser !== 'undefined' && !!currentUser && APP_VIEWS.includes(view));
    bar.querySelectorAll('button').forEach(b => b.dataset.view === view ? b.setAttribute('aria-current','page') : b.removeAttribute('aria-current'));
  }
  new MutationObserver(paintTabs).observe(document.body, { attributes:true, attributeFilter:['data-view'] });
  new MutationObserver(paintTabs).observe($('authArea'), { childList:true });
  paintTabs();

  /* ---------- ritual deck ---------- */
  const TIMES = ['morning','night','anytime'];
  const NAMES = { morning:'Morning', night:'Evening', anytime:'Anytime' };
  const panel = $('habitsPanel');
  const blocks = TIMES.map(t => panel.querySelector(`.habit-block[data-time="${t}"]`));
  const seg = el('<div class="sx-seg" role="group" aria-label="Choose a ritual"></div>');
  const deck = el('<div class="sx-deck"></div>');
  const deckbar = el('<div class="sx-deckbar"><button type="button" aria-label="Previous ritual">←</button><div class="sx-dots"></div><button type="button" aria-label="Next ritual">→</button></div>');
  const [prev, dots, next] = deckbar.children;
  let at = 0, placed = false;
  const go = i => { at = Math.max(0, Math.min(2, i)); deck.scrollTo({ left: blocks[at].offsetLeft - blocks[0].offsetLeft }); paintDeck(); };
  TIMES.forEach((t, i) => {
    const s = el(`<button type="button">${NAMES[t]}</button>`); s.onclick = () => go(i); seg.appendChild(s);
    const d = el(`<button type="button" aria-label="${NAMES[t]} ritual"></button>`); d.onclick = () => go(i); dots.appendChild(d);
  });
  prev.onclick = () => go(at - 1); next.onclick = () => go(at + 1);
  panel.insertBefore(seg, blocks[0]);
  panel.insertBefore(deck, blocks[0]);
  blocks.forEach(b => {
    deck.appendChild(b);
    b.querySelector('.habit-block-head').after(el('<div class="sx-hero"></div>'));
    const foot = el('<div class="sx-cardfoot"><button type="button" class="sx-cta">Continue ritual</button><button type="button" class="sx-link" aria-pressed="false">Edit list</button></div>');
    b.appendChild(foot);
    const [cont, edit] = foot.children;
    /* moves you to the next open step; only your own tap on it marks it done */
    cont.onclick = () => { const c = b.querySelector('.habit-check:not(.done)') || b.querySelector('.habit-blank-input'); if (c) c.focus(); };
    edit.onclick = () => { const on = b.classList.toggle('sx-editing'); edit.setAttribute('aria-pressed', on); edit.textContent = on ? 'Done editing' : 'Edit list'; decorateDeck(); };
  });
  deck.after(deckbar);
  const pick = el(`<label class="sx-pick">Companion (optional)<select>${Object.entries(PETS).map(([k,v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>`);
  const select = pick.querySelector('select'); select.value = cardPet();
  select.onchange = () => { try { localStorage.setItem('sx_companion', select.value); } catch(e){} decorateDeck(); if (document.querySelector('#myLibraryList .sx-tile')) loadMyLibrary(); };
  deckbar.after(pick);
  deck.addEventListener('scroll', () => {
    const w = blocks[1].offsetLeft - blocks[0].offsetLeft;
    if (!w) return;
    const i = deck.scrollLeft >= deck.scrollWidth - deck.clientWidth - 4 ? 2 : Math.round(deck.scrollLeft / w);
    if (i !== at){ at = i; paintDeck(); }
  }, { passive:true });
  function paintDeck(){
    [...seg.children].forEach((s, i) => s.setAttribute('aria-pressed', i === at));
    [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === at));
    prev.disabled = at === 0; next.disabled = at === 2;
  }
  async function decorateDeck(){
    const day = typeof habitCycleDay === 'function' ? habitCycleDay() : 0;
    blocks.forEach(b => {
      const hero = b.querySelector('.sx-hero');
      const k = cardPet(), html = k ? `<img class="sx-pet" src="img/sanctuary/${k}.webp" alt="${PETS[k]}">` : '';
      hero.hidden = !k;
      if (hero.dataset.html !== html){ hero.innerHTML = html; hero.dataset.html = html; }
      const head = b.querySelector('.habit-block-head');
      let tag = head.querySelector('.sx-day');
      if (!tag){ tag = el('<div class="sx-day"></div>'); head.querySelector('h3').after(tag); }
      tag.textContent = day ? `Day ${day} of 21` : '';
      const editing = b.classList.contains('sx-editing');
      b.querySelectorAll('input.habit-name').forEach(i => i.readOnly = !editing);
      const checks = [...b.querySelectorAll('.habit-check')], cont = b.querySelector('.sx-cta');
      const done = checks.length && checks.every(c => c.classList.contains('done'));
      cont.disabled = !!done;
      cont.textContent = done ? 'Ritual complete ✦' : checks.length ? 'Continue ritual' : 'Add your first step';
    });
    if (!placed && deck.offsetWidth){ placed = true; const t = typeof currentRitualTime === 'function' ? currentRitualTime() : 'morning'; go(Math.max(0, TIMES.indexOf(t))); }
    paintDeck();
  }
  const drawHabits = window.renderHabits;
  window.renderHabits = function(){ const r = drawHabits.apply(this, arguments); decorateDeck(); return r; };
  paintDeck();

  /* ---------- journal shelf ---------- */
  const journal = $('journal'), jpanel = $('journalPanel');
  const cover = (bg, ink, art) => `<svg class="sx-cover" viewBox="0 0 88 88" aria-hidden="true"><rect width="88" height="88" fill="${bg}"/><rect width="9" height="88" fill="${ink}" opacity=".18"/>${art}</svg>`;
  const BOOKS = [
    ['received', 'Gratitude', cover('#B8CABB','#252039','<circle cx="49" cy="58" r="14" fill="#E9BB77"/><path d="M49 34v-9M31 42l-7-6M67 42l7-6" stroke="#FFF3DD" stroke-width="3" stroke-linecap="round"/><path d="M9 68q20-10 38 0t41-2v22H9z" fill="#FFF3DD"/>')],
    ['manifesting', 'Manifesting', cover('#45395F','#000','<path d="M34 76V44a15 15 0 0 1 30 0v32z" fill="#E9BB77"/><path d="M49 30v46M34 54h30" stroke="#45395F" stroke-width="3"/><path d="M71 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FFF3DD"/>')],
    ['pages', 'Daily pages', cover('#E9BB77','#252039','<g stroke="#B8CABB" stroke-width="3"><path d="M38 88V54M62 88V44"/></g><circle cx="38" cy="48" r="11" fill="#FFF3DD"/><circle cx="62" cy="38" r="13" fill="#FFF3DD"/><circle cx="38" cy="48" r="4" fill="#E9BB77"/><circle cx="62" cy="38" r="5" fill="#E9BB77"/>')],
  ];
  const shelf = el('<div class="sx-shelf"></div>');
  BOOKS.forEach(([key, title, art]) => {
    const b = el(`<button type="button" class="sx-book" data-book="${key}">${art}<span><b>${title}</b><small>${key === 'pages' ? 'Your handwritten pages' : ''}</small></span><span aria-hidden="true" style="flex:0">›</span></button>`);
    b.onclick = () => key === 'pages' ? showRitualsPage('calendar') : openBook(key);
    shelf.appendChild(b);
  });
  const newEntry = el('<button type="button" class="sx-cta">+ New entry</button>');
  newEntry.onclick = () => { openBook(journalTab); $('journalInput').focus(); };
  shelf.appendChild(newEntry);
  const back = el('<button type="button" class="sx-link sx-back">← All journals</button>');
  back.onclick = () => { journal.classList.remove('sx-open'); countEntries(); };
  const tabs = journal.querySelector('.journal-tabs');
  tabs.before(back, shelf);
  function openBook(key){ journal.classList.add('sx-open'); setJournalTab(key); }
  async function countEntries(){
    if (!sb || !currentUser || !journal.classList.contains('sx-has-access')) return;
    for (const key of ['received','manifesting']){
      const { data, error } = await sb.from('journal_entries').select('id').eq('category', key);
      if (error || !data) continue;
      shelf.querySelector(`[data-book="${key}"] small`).textContent = data.length === 1 ? '1 entry' : `${data.length} entries`;
    }
  }
  /* the shelf only appears once the existing gate has let this person in */
  new MutationObserver(() => {
    const ok = jpanel.style.display === 'block';
    /* setJournalTab() hides the panel for a moment while it re-checks access */
    if (ok && !journal.classList.contains('sx-has-access')){ journal.classList.add('sx-has-access'); countEntries(); }
    else if (!ok && ($('journalLocked').style.display === 'block' || $('journalUpgrade').style.display === 'block')) journal.classList.remove('sx-has-access','sx-open');
  }).observe(journal, { subtree:true, attributes:true, attributeFilter:['style'] });
  const openJournal = window.showJournalPage;
  window.showJournalPage = function(tab){ journal.classList.toggle('sx-open', !!tab); const r = openJournal.apply(this, arguments); countEntries(); return r; };
})();
