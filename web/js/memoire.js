// Ce que l'appareil garde : réglages, films en cours, ma liste (localStorage) et fiches, playlist (IndexedDB).

const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('hoodvision.' + k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem('hoodvision.' + k, JSON.stringify(v)); } catch { /* stockage plein ou interdit */ } };

export const reglages = lire('reglages', {});
export function regler(modif) { Object.assign(reglages, modif); ecrire('reglages', reglages); }
if (!reglages.appareilId) regler({ appareilId: Math.random().toString(36).slice(2, 8) });

// Chaque valeur porte sa date « m ». En cas de désaccord entre deux appareils, la plus récente gagne.
export const etat = Object.assign({ progres: {}, liste: {}, corrections: {} }, lire('etat', {}));
const abonnes = new Set();
export const surEtat = (f) => abonnes.add(f);
function change(origine) { ecrire('etat', etat); for (const f of abonnes) f(origine); }

export function noter(famille, id, valeur, m = Date.now()) {
  etat[famille][id] = { ...valeur, m };
  change('ici');
}
export function fusionner(autre) {
  let neuf = false;
  for (const famille of ['progres', 'liste', 'corrections']) {
    for (const [id, v] of Object.entries(autre?.[famille] || {})) {
      if (v && typeof v.m === 'number' && v.m > (etat[famille][id]?.m || 0)) { etat[famille][id] = v; neuf = true; }
    }
  }
  if (neuf) change('ailleurs');
  return neuf;
}

// Position de lecture. Fini à 95 %, ou quand il reste moins de 2 minutes sur un titre de plus de 20 minutes.
export function noterPosition(id, p, d, m = Date.now()) {
  if (!(d > 0) || p < 5) return;
  const f = p > d * 0.95 || (d > 1200 && d - p < 120) ? 1 : 0;
  noter('progres', id, { p: Math.round(p), d: Math.round(d), f, a: reglages.appareil || '' }, m);
}
export const position = (id) => { const x = etat.progres[id]; return x && !x.x && !x.f ? x : null; };
export const vu = (id) => !!(etat.progres[id]?.f && !etat.progres[id].x);
export const dansListe = (id) => !!etat.liste[id]?.o;

/* Films et séries en cours, du plus récent au plus ancien.
   Un épisode terminé laisse la place au suivant. */
export function enCours(bib) {
  const par = new Map();
  for (const [id, x] of Object.entries(etat.progres)) {
    const t = bib.lisibles.get(id);
    if (!t || x.x) continue;
    const deja = par.get(t.fiche.id);
    if (!deja || deja.x.m < x.m) par.set(t.fiche.id, { t, x });
  }
  const r = [];
  for (const { t, x } of par.values()) {
    if (!x.f) r.push({ t, p: x.p, d: x.d, m: x.m, a: x.a });
    else { const s = bib.suivants(t)[0]; if (s) r.push({ t: s, p: 0, d: 0, m: x.m, a: '' }); }
  }
  return r.sort((a, b) => b.m - a.m);
}

// --- grande mémoire --------------------------------------------------------
let base = null;
const ouvrir = () => base ||= new Promise((ok) => {
  try {
    const r = indexedDB.open('hoodvision', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fiches'); r.result.createObjectStore('divers'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
});
const secours = new Map();
async function acces(magasin, mode, action) {
  const b = await ouvrir();
  if (!b) return undefined;
  return new Promise((ok) => {
    try {
      const tr = b.transaction(magasin, mode), rep = action(tr.objectStore(magasin));
      tr.oncomplete = () => ok(rep?.result);
      tr.onerror = tr.onabort = () => ok(undefined);
    } catch { ok(undefined); }
  });
}
export const garder = (magasin, k, v) => { secours.set(magasin + k, v); return acces(magasin, 'readwrite', (s) => s.put(v, k)); };
export const reprendre = async (magasin, k) => (await acces(magasin, 'readonly', (s) => s.get(k))) ?? secours.get(magasin + k);
export async function toutReprendre(magasin) {
  const b = await ouvrir();
  if (!b) return new Map();
  return new Promise((ok) => {
    const m = new Map(), c = b.transaction(magasin).objectStore(magasin).openCursor();
    c.onsuccess = () => { if (c.result) { m.set(c.result.key, c.result.value); c.result.continue(); } else ok(m); };
    c.onerror = () => ok(m);
  });
}
export async function toutEffacer() {
  for (const m of ['fiches', 'divers']) await acces(m, 'readwrite', (s) => s.clear());
  for (const k of ['reglages', 'etat']) try { localStorage.removeItem('hoodvision.' + k); } catch { /* rien à effacer */ }
}
