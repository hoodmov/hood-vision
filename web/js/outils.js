const TRACES = {
  lecture: 'M7 4.5v15l12.5-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  coche: 'M9.5 17.2 4.8 12.5l1.5-1.5 3.2 3.2 8.2-8.2 1.5 1.5z', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 13.5h-2V11h2zM13 9h-2V7h2z',
  loupe: 'M10.5 4a6.5 6.5 0 1 0 4 11.6l4.4 4.4 1.4-1.4-4.4-4.4A6.5 6.5 0 0 0 10.5 4zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z',
  reglage: 'M4 7h9.2a3 3 0 0 0 5.6 0H20V5h-1.2a3 3 0 0 0-5.6 0H4zm0 12h1.2a3 3 0 0 0 5.6 0H20v-2h-9.2a3 3 0 0 0-5.6 0H4zM16 5a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM8 17a1 1 0 1 1 0 2 1 1 0 0 1 0-2z',
  maison: 'M12 3.5 3.5 10.6V20h6v-5.5h5V20h6v-9.4z', film: 'M4 5h16v14H4zm2 2v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zm10-8v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2z',
  serie: 'M4 6h16v10H4zm5 12h6v2H9z', top: 'M5 20h3.5v-7H5zm5.2 0h3.6V4h-3.6zM15.5 20H19V9h-3.5z', bas: 'M6.7 9 12 14.3 17.3 9l1.4 1.4L12 17.1l-6.7-6.7z',
  retour: 'M20 11H7.8l5.1-5.1L11.5 4.5 4 12l7.5 7.5 1.4-1.4L7.8 13H20z', croix: 'm6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z',
  recul: 'M11 6 4 12l7 6zm9 0-7 6 7 6z', avance: 'M13 6l7 6-7 6zM4 6l7 6-7 6z', suivant: 'M5 5v14l10-7zM16.5 5H19v14h-2.5z',
  plein: 'M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z', airplay: 'M4 5h16v11h-3v-2h1V7H6v7h1v2H4zm8 8 5 6H7z',
  etoile: 'm12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z',
};
const SVG = 'http://www.w3.org/2000/svg';
export function icone(nom) {
  const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TRACES[nom]);
  s.append(p);
  return s;
}
// Construit un élément. Les textes passent par des nœuds texte : un titre de playlist ne peut pas injecter de code.
export function h(nom, attributs = {}, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attributs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const x of enfants.flat()) if (x != null && x !== false && x !== '') e.append(x);
  return e;
}
let attente;
export function avis(texte) {
  document.querySelector('.avis')?.remove();
  const a = h('div', { class: 'avis', role: 'status' }, texte);
  document.body.append(a);
  clearTimeout(attente);
  attente = setTimeout(() => a.remove(), 4200);
}
export const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
