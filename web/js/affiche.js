/* Affiche de secours, quand TMDB n'a pas d'image : une sphère de lumière aux couleurs du titre,
   nette à gauche, vue à travers des carreaux de verre à droite. */
const PALETTES = [['#f26a2c', '#2a0d16'], ['#f6a43a', '#3a1420'], ['#6fa3c4', '#101a2c'], ['#d9482a', '#141c2a'], ['#c9ced8', '#232b38'], ['#e8693f', '#1b2740'], ['#8fb0c6', '#2c1420'], ['#f2c27a', '#40201a']];
export const palette = (graine) => PALETTES[[...graine].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length];

export function composer(titre, annee, couleurs = palette(titre)) {
  const a = document.createElement('div');
  a.className = 'typo';
  a.style.setProperty('--c1', couleurs[0]);
  a.style.setProperty('--c2', couleurs[1]);
  const t = document.createElement('span'), plusLong = Math.max(...titre.split(/\s+/).map((m) => m.length));
  t.textContent = titre;
  t.style.fontSize = Math.min(15, 150 / Math.max(plusLong, 10), titre.length > 32 ? 11 : 15).toFixed(1) + 'cqw';
  a.append(t);
  if (annee) { const s = document.createElement('small'); s.textContent = annee; a.append(s); }
  return a;
}
