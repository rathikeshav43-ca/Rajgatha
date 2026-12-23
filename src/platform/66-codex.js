// Codex · "Bakhar": the in-game encyclopedia of Swarajya's world — forts, temples, people, weapons, customs, festivals.
// Any system defines entries at load time and unlocks them in play:
//   Codex50.define(id, {cat, title, text, src})   cat ∈ CODEX_CATS50 keys; src = optional reference URL
//   Codex50.unlock(id) → true the first time (shows a toast)      Codex50.has(id)      Codex50.open(cat?)
// Saved as state.codex050 = {id: day unlocked}; cleaned by cleanCodex50 in validate13 (runtime/600).
const CODEX_CATS50 = {people: 'People', forts: 'Forts', temples: 'Temples & faith', customs: 'Customs & daily life', weapons: 'Arms & warfare', festivals: 'Festivals', events: 'Events'};
const CODEX50 = {};
function cleanCodex50(raw) { const o = {}; if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw).slice(0, 2000)) if (typeof k === 'string' && k.length < 60 && Number.isFinite(v)) o[k] = v; return o; }
const Codex50 = {
  define(id, e) { CODEX50[id] = {cat: CODEX_CATS50[e.cat] ? e.cat : 'customs', title: e.title || id, text: e.text || '', src: e.src || ''}; },
  book() { return state.codex050 = state.codex050 && typeof state.codex050 === 'object' ? state.codex050 : {}; },
  has(id) { return !!this.book()[id]; },
  unlock(id) { if (!CODEX50[id] || this.has(id)) return false; this.book()[id] = state.days || 1; notify('Codex · ' + CODEX50[id].title); if (typeof save === 'function') save(); return true; },
  open(cat) {
    const b = this.book(), cats = Object.keys(CODEX_CATS50), c = CODEX_CATS50[cat] ? cat : cats.find(k => Object.keys(CODEX50).some(id => CODEX50[id].cat === k && b[id])) || 'people';
    const ids = Object.keys(CODEX50).filter(id => CODEX50[id].cat === c);
    open(`<div class="tag">Codex · Bakhar of Swarajya</div><h1>${esc(CODEX_CATS50[c])}</h1>
      <div class="codex50-tabs">${cats.map(k => { const n = Object.keys(CODEX50).filter(id => CODEX50[id].cat === k), got = n.filter(id => b[id]).length; return `<button data-action="codex50:${k}" class="${k === c ? 'on' : ''}">${esc(CODEX_CATS50[k])} <small>${got}/${n.length}</small></button>`; }).join('')}</div>
      ${ids.map(id => b[id] ? `<details class="codex50-entry"><summary>${esc(CODEX50[id].title)}</summary><p>${esc(CODEX50[id].text)}</p>${CODEX50[id].src ? `<a href="${esc(CODEX50[id].src)}" target="_blank" rel="noopener noreferrer">Reference</a>` : ''}</details>` : `<div class="codex50-entry locked">？ Undiscovered</div>`).join('') || '<p>No entries yet.</p>'}
      ${btn('Close', '', 'close')}`);
  }
};
globalThis.Codex50 = Codex50;
ACT50.codex50 = k => Codex50.open(k.split(':')[1]);
