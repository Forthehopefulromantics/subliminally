/* playful-art.js — the flat, pastel illustrations for the Evidence Bank and Life Plan

   Part of Subliminally. Plain script, loaded before evidence.js and mandala.js.
   Every picture is a small inline SVG drawn here, so there are no image files to
   load, nothing to go missing offline, and the colours can follow the theme.
   Flat shapes only: no gradients, no shadows, no realism.

   Motion lives in css/playful.css and is switched off by prefers-reduced-motion
   and by the person's own "Reduce motion" choice (see plMotionOk). */
(function(root){
  'use strict';

  const PINK = '#F9B4C2', PINK_D = '#F29AAE', HEART = '#EF6A80', GOLD = '#F5A524', LAV = '#B79AE3', LAV_D = '#9C7FD0',
        CREAM = '#FFF6E8', PLUM = '#3B2457', LEAF = '#7FBF7F', LEAF_D = '#5FA463', SOIL = '#8A5A3C';

  /* Four-point sparkle centred on 0,0. */
  function star(x, y, s, fill, cls){
    const a = s, b = s * 0.28;
    return `<path class="${cls || 'pl-star'}" d="M${x} ${y - a} L${x + b} ${y - b} L${x + a} ${y} L${x + b} ${y + b} L${x} ${y + a} L${x - b} ${y + b} L${x - a} ${y} L${x - b} ${y - b} Z" fill="${fill || GOLD}"/>`;
  }

  /* The piggy bank. `mode` is only a label for tests and screen readers; all the
     motion is CSS on the classes below. */
  function pigSvg(opts){
    const o = opts || {};
    const label = o.label || 'A pink piggy bank with a lavender bow';
    return `<svg class="pl-pig-svg" viewBox="0 0 220 170" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
      <g class="pl-pig-sparkles">${star(26, 40, 10)}${star(196, 30, 8)}${star(190, 118, 7)}</g>
      <g class="pl-pig-body">
        <ellipse cx="110" cy="154" rx="62" ry="6" fill="${PLUM}" opacity=".08"/>
        <rect x="64" y="124" width="22" height="26" rx="10" fill="${PINK_D}"/>
        <rect x="128" y="124" width="22" height="26" rx="10" fill="${PINK_D}"/>
        <path d="M176 86 q22 -6 16 -26 q-10 10 -20 8" fill="none" stroke="${PINK_D}" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="108" cy="92" rx="74" ry="56" fill="${PINK}"/>
        <path d="M64 48 L70 20 L96 40 Z" fill="${PINK_D}"/>
        <path d="M70 26 L88 40 L72 42 Z" fill="${PINK}"/>
        <rect x="96" y="38" width="34" height="8" rx="4" fill="${HEART}" opacity=".55"/>
        <g class="pl-pig-bow"><path d="M138 42 q28 -26 40 -8 q-6 22 -40 8 Z" fill="${LAV}"/><path d="M138 42 q-6 -32 -34 -26 q-6 22 34 26 Z" fill="${LAV_D}" opacity=".85"/><circle cx="138" cy="42" r="7" fill="${LAV_D}"/></g>
        <ellipse cx="46" cy="98" rx="24" ry="20" fill="${PINK_D}"/>
        <ellipse cx="40" cy="98" rx="4.2" ry="6" fill="${PLUM}" opacity=".75"/><ellipse cx="54" cy="98" rx="4.2" ry="6" fill="${PLUM}" opacity=".75"/>
        <path d="M62 74 q8 -7 16 0" fill="none" stroke="${PLUM}" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M0 6 C-13 -2 -7 -13 0 -6 C7 -13 13 -2 0 6 Z" fill="${HEART}" transform="translate(92 112) scale(1.25)"/>
        <path class="pl-pig-star" d="M150 100 l6 -16 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6 Z" fill="${GOLD}"/>
      </g>
    </svg>`;
  }

  /* A potted seedling with a daisy on the pot. */
  function seedlingSvg(){
    return `<svg class="pl-seedling-svg" viewBox="0 0 200 190" role="img" aria-label="A small seedling in a lavender pot" xmlns="http://www.w3.org/2000/svg">
      <g class="pl-seed-rays"><rect x="94" y="8" width="8" height="22" rx="4" fill="${GOLD}"/><rect x="64" y="20" width="8" height="20" rx="4" fill="${GOLD}" transform="rotate(-32 68 30)"/><rect x="124" y="20" width="8" height="20" rx="4" fill="${GOLD}" transform="rotate(32 128 30)"/></g>
      <g class="pl-seed-sprout">
        <path d="M100 108 V66" stroke="${LEAF_D}" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M100 72 C70 74 54 58 56 40 C80 38 98 50 100 72 Z" fill="${LEAF}"/>
        <path d="M100 72 C130 74 148 58 144 38 C120 36 102 50 100 72 Z" fill="${LEAF}"/>
      </g>
      <ellipse cx="100" cy="112" rx="50" ry="9" fill="${SOIL}"/>
      <path d="M52 112 H148 L138 176 Q137 182 130 182 H70 Q63 182 62 176 Z" fill="${LAV}"/>
      <rect x="46" y="104" width="108" height="16" rx="8" fill="${LAV_D}"/>
      <g transform="translate(100 150)"><circle r="5" fill="${GOLD}"/>${[0,1,2,3,4,5].map(i => `<ellipse cx="0" cy="-10" rx="5" ry="7" fill="#fff" transform="rotate(${i * 60})"/>`).join('')}<circle r="4.6" fill="${GOLD}"/></g>
    </svg>`;
  }

  /* A leaf-shaped checkbox, drawn once and filled when done. */
  function leafSvg(done){
    return `<svg class="pl-leaf-svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M5 27 C3 12 12 4 28 4 C29 20 21 28 5 27 Z" fill="${done ? LEAF : 'none'}" stroke="${LEAF_D}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M6 26 L19 13" stroke="${done ? '#fff' : LEAF_D}" stroke-width="2" stroke-linecap="round" fill="none"/>
      ${done ? `<path d="M11 17 l4 4 l8 -9" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` : ''}
    </svg>`;
  }

  /* Hues for the eight petals, in the order the categories sit (top, clockwise). */
  const PETAL_HUES = [345, 100, 350, 45, 235, 275, 205, 290];
  /* Vibrancy: 0 = softest pastel, 4 = fully saturated. More steps done never
     removes colour; with no steps done the petal is simply its quiet self. */
  function vibrancy(pct){
    if (pct >= 100) return 4;
    if (pct >= 67) return 3;
    if (pct >= 34) return 2;
    if (pct > 0) return 1;
    return 0;
  }
  function petalFill(i, level){
    const h = PETAL_HUES[i % 8], sat = 38 + level * 13, light = 88 - level * 5;
    return `hsl(${h} ${sat}% ${light}%)`;
  }

  /* The eight-petal flower. `cats` is an array of 8 { id, title, done, total, pct }
     (or null for a missing category). Petals are real buttons for keyboard and
     screen-reader users. Progress is carried by the fill, by the "done/total"
     text on the petal and by the aria-label -- never by colour alone. */
  function flowerSvg(cats, opts){
    const o = opts || {};
    const cx = 160, cy = 160;
    let petals = '', labels = '';
    for (let i = 0; i < 8; i++){
      const c = cats[i];
      if (!c) continue;
      const ang = i * 45, rad = ang * Math.PI / 180;
      const lvl = vibrancy(c.pct);
      const lx = cx + 86 * Math.sin(rad), ly = cy - 86 * Math.cos(rad);
      const name = String(c.title || '');
      const shown = name.length > 12 ? name.slice(0, 11) + '…' : name;
      const status = c.total ? `${c.done} of ${c.total} steps done` : 'no steps yet';
      const sparkle = o.sparkleId && o.sparkleId === c.id;
      petals += `<g class="pl-petal lv${lvl}${sparkle ? ' pl-sparkle' : ''}${o.bloom ? ' pl-bloom' : ''}" style="--i:${i}" role="button" tabindex="0" data-cat="${c.id}"
          aria-label="${esc(name)}, ${status}">
        <title>${esc(name)} — ${status}</title>
        <g transform="rotate(${ang} ${cx} ${cy})"><path class="pl-petal-shape" d="M160 112 C128 100 122 46 160 20 C198 46 192 100 160 112 Z" fill="${petalFill(i, lvl)}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></g>
        <text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="middle" class="pl-petal-name">${esc(shown)}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="middle" class="pl-petal-count">${c.total ? (c.pct >= 100 ? '✓ ' : '') + c.done + '/' + c.total : '＋'}</text>
        ${sparkle ? star(lx + 22, ly - 22, 9) + star(lx - 24, ly + 18, 6) : ''}
      </g>`;
    }
    return `<svg class="pl-flower-svg" viewBox="0 0 320 330" role="group" aria-label="${esc(o.label || 'Your life plan, eight petals')}" xmlns="http://www.w3.org/2000/svg">
      <g class="pl-stem"><path d="M160 262 V318" stroke="${LEAF_D}" stroke-width="9" stroke-linecap="round" fill="none"/>
        <path d="M160 308 C128 312 100 300 92 280 C124 276 150 288 160 308 Z" fill="${LEAF}"/><path d="M160 308 C192 312 220 300 228 280 C196 276 170 288 160 308 Z" fill="${LEAF}"/></g>
      ${petals}
      <circle cx="${cx}" cy="${cy}" r="48" fill="${CREAM}" stroke="#fff" stroke-width="3"/>
    </svg>`;
  }

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }

  /* A tiny flower used as the Mandala badge on a routine task. */
  function miniFlower(i){
    const lvl = 3;
    return `<svg class="pl-mini-flower" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${[0,1,2,3,4].map(k => `<ellipse cx="12" cy="6.2" rx="3.6" ry="5" fill="${petalFill(i == null ? 5 : i, lvl)}" transform="rotate(${k * 72} 12 12)"/>`).join('')}<circle cx="12" cy="12" r="3.2" fill="${CREAM}"/></svg>`;
  }

  /* Whether motion should play: the browser setting AND the person's own choice. */
  function motionOk(){
    try {
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      if (root.localStorage && root.localStorage.getItem('pl_reduce_motion') === '1') return false;
    } catch(e){}
    return true;
  }
  /* Haptics are off unless the person turns them on. */
  function haptic(ms){
    try { if (root.localStorage.getItem('pl_haptics') === '1' && root.navigator && root.navigator.vibrate) root.navigator.vibrate(ms || 20); } catch(e){}
  }

  /* Body class that every animation in playful.css hangs off. */
  function applyMotionClass(){ if (root.document && root.document.body) root.document.body.classList.toggle('pl-motion', motionOk()); }
  if (root.document){
    if (root.document.body) applyMotionClass(); else root.document.addEventListener('DOMContentLoaded', applyMotionClass);
    if (root.matchMedia){ try { root.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyMotionClass); } catch(e){} }
  }

  /* The two optional switches, shared by the Evidence Bank and Life Plan screens.
     Both are off-by-choice: motion follows the device unless turned down here, and
     haptics stay off until turned on. There are no sound effects. */
  function prefsHtml(){
    let rm = false, hp = false;
    try { rm = root.localStorage.getItem('pl_reduce_motion') === '1'; hp = root.localStorage.getItem('pl_haptics') === '1'; } catch(e){}
    return `<div class="pl-prefs"><label><input type="checkbox" ${rm ? 'checked' : ''} onchange="PlayfulArt.setPref('pl_reduce_motion', this.checked)"> Reduce motion</label>
      <label><input type="checkbox" ${hp ? 'checked' : ''} onchange="PlayfulArt.setPref('pl_haptics', this.checked)"> Gentle vibration on supported phones</label></div>`;
  }
  function setPref(key, on){
    try { if (on) root.localStorage.setItem(key, '1'); else root.localStorage.removeItem(key); } catch(e){}
    applyMotionClass();
  }

  root.PlayfulArt = { prefsHtml, setPref, applyMotionClass, pigSvg, seedlingSvg, leafSvg, flowerSvg, miniFlower, star, vibrancy, petalFill, motionOk, haptic, PETAL_HUES };
  root.plMotionOk = motionOk;
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PlayfulArt;
})(typeof window !== 'undefined' ? window : globalThis);
