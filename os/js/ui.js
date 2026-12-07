/* ui.js — small DOM helpers. No framework: views are functions that return elements. */

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'disabled') el.disabled = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

const P = {
  today: '<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  routine: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  plan: '<path d="M12 3l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.4 7 18.2l1.2-5.6L4 8.8l5.6-.6z"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  wellness: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  money: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2 0 3 5.8 1.3 5.8 4.3 0 1.2-1.2 2-3 2-1.4 0-2.5-.6-3-1.6M12 6v1.7M12 16.3V18"/>',
  journal: '<path d="M6 3.5h11a2 2 0 0 1 2 2v15H8a2 2 0 0 1-2-2z"/><path d="M6 18.5a2 2 0 0 1 2-2h11M10 8h5"/>',
  inbox: '<path d="M3.5 13l2.5-7.5h12l2.5 7.5v5.5a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 18.5z"/><path d="M3.5 13H9a3 3 0 0 0 6 0h5.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
export function icon(name, size) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.7'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true'); if (size) { s.setAttribute('width', size); s.setAttribute('height', size); }
  s.innerHTML = P[name] || ''; return s;
}

/* ---- toasts: text-first, never sound ---- */
export function toast(msg, kind) {
  let box = $('.toasts'); if (!box) { box = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
  const t = h('div', { class: `toast ${kind || ''}` }, msg); box.append(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 7000 : 3800);
}

/* ---- sheets ---- */
let openCount = 0;
export function openSheet(title, body, { onClose } = {}) {
  const prev = document.activeElement;
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey); if (--openCount === 0) document.body.style.overflow = ''; if (prev && prev.focus) prev.focus(); if (onClose) onClose(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('header', {}, h('h2', {}, title), h('button', { class: 'iconbtn', 'aria-label': 'Close', onclick: close }, icon('x'))), body);
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) close(); } }, sheet);
  document.body.append(scrim); openCount++; document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey);
  const first = sheet.querySelector('input,textarea,select,button.btn'); if (first) first.focus();
  return { close, sheet };
}
export function confirmSheet(title, message, confirmLabel, danger) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const body = h('div', { class: 'stack' }, h('p', {}, message),
      h('div', { class: 'row' },
        h('button', { class: `btn ${danger ? 'danger' : ''}`, onclick: () => { finish(true); s.close(); } }, confirmLabel || 'Confirm'),
        h('button', { class: 'btn ghost', onclick: () => { finish(false); s.close(); } }, 'Cancel')));
    const s = openSheet(title, body, { onClose: () => finish(false) });
  });
}

/* ---- form fields ---- */
export function field(label, input, cls) { return h('label', { class: `f ${cls || ''}` }, label, input); }
export function selectEl(options, value, attrs) {
  const s = h('select', attrs || {}, options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h('option', { value: v, selected: v === value }, l); }));
  if (value != null) s.value = value; return s;
}

/* ---- formatting ---- */
export const money = (n, cents) => {
  const v = Number(n || 0); const neg = v < 0;
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: cents || (Math.abs(v) % 1 ? 2 : 0), maximumFractionDigits: 2 });
  return (neg ? '-$' : '$') + s;
};
export const pct = (v) => (v == null ? '—' : `${Math.round(v)}%`);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---- visuals ---- */
export function ring(value, label, { protectedLabel, size } = {}) {
  const r = 38, c = 2 * Math.PI * r; const v = value == null ? 0 : Math.max(0, Math.min(100, value));
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', '0 0 88 88');
  svg.innerHTML = `<circle cx="44" cy="44" r="${r}" fill="none" stroke="var(--sunk)" stroke-width="8"/><circle cx="44" cy="44" r="${r}" fill="none" stroke="var(--lilac)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * v / 100).toFixed(1)} ${c.toFixed(1)}" ${v <= 0 ? 'opacity="0"' : ''}/>`;
  const wrap = h('div', { class: `ring ${protectedLabel ? 'protected' : ''}`, role: 'img', 'aria-label': `${label}: ${value == null ? protectedLabel || 'no score yet' : Math.round(v) + ' percent'}` },
    svg, h('b', {}, value == null ? (protectedLabel || '—') : `${Math.round(v)}%`));
  return h('div', {}, wrap, h('div', { class: 'ring-lbl' }, label));
}
export function bar(value, tone) {
  return h('div', { class: `bar ${tone || ''}`, role: 'progressbar', 'aria-valuenow': Math.round((value || 0) * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${Math.max(0, Math.min(1, value || 0)) * 100}%` }));
}
export function barChart(data, { goal, height = 150 } = {}) {
  const W = 560, H = height, pad = 22, bw = (W - pad * 2) / data.length;
  const g = goal != null ? `<line x1="${pad}" x2="${W - pad}" y1="${H - 18 - (H - 36) * goal / 100}" y2="${H - 18 - (H - 36) * goal / 100}" stroke="var(--candle)" stroke-dasharray="4 4"/><text x="${W - pad}" y="${H - 22 - (H - 36) * goal / 100}" text-anchor="end">goal ${goal}%</text>` : '';
  const bars = data.map((d, i) => {
    const x = pad + i * bw + 4, w = bw - 8, v = d.value == null ? 0 : Math.min(100, d.value), bh = (H - 36) * v / 100;
    return `<rect x="${x}" y="${H - 18 - bh}" width="${w}" height="${Math.max(bh, d.value == null ? 2 : 1)}" rx="5" fill="${d.value == null ? 'var(--sunk)' : 'var(--lilac)'}"><title>${esc(d.label)}: ${d.value == null ? 'not started' : Math.round(d.value) + '%'}</title></rect><text x="${x + w / 2}" y="${H - 4}" text-anchor="middle">${esc(d.label)}</text>`;
  }).join('');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'chart'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Weekly execution: ' + data.map((d) => `${d.label} ${d.value == null ? 'not started' : Math.round(d.value) + ' percent'}`).join(', '));
  svg.innerHTML = g + bars; return svg;
}
