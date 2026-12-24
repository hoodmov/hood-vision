// Navigation à la télécommande : flèches, OK et Retour.
const CIBLES = 'a[href],button:not([disabled]),input,textarea,[tabindex="0"]';
const visible = (r) => r.width > 0 && r.height > 0;

export function cibles(zone) { return [...zone.querySelectorAll(CIBLES)].filter((e) => !e.closest('[hidden]')); }
const zoneActive = () => document.querySelector('.lecteur') || document.querySelector('.panneau') || document.body;

export function viser(e, doux = true) {
  if (!e) return;
  e.focus({ preventScroll: true });
  if (e.closest('.barre')) { document.getElementById('page').scrollTop = 0; return; }
  const rang = e.closest('.rangee');
  if (rang) {
    const b = rang.querySelector('.bande');
    if (b.contains(e)) {
      const r = e.getBoundingClientRect(), z = b.getBoundingClientRect(), marge = z.width * 0.08;
      if (r.left < z.left + marge || r.right > z.right - marge) b.scrollBy({ left: r.left - z.left - (r.right > z.right - marge ? z.width * 0.45 : marge), behavior: doux ? 'smooth' : 'auto' });
    }
    rang.scrollIntoView({ block: rang.closest('.rangees-tele') ? 'start' : 'center', behavior: doux ? 'smooth' : 'auto' });
  } else e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: doux ? 'smooth' : 'auto' });
}

export function deplacer(sens, repete = false) {
  const zone = zoneActive(), tous = cibles(zone), ici = document.activeElement;
  if (!ici || ici === document.body || !zone.contains(ici)) { viser(zone.querySelector('[data-premier]') || tous[0]); return true; }
  const a = ici.getBoundingClientRect(), horizontal = sens === 'gauche' || sens === 'droite';
  const cand = [];
  for (const e of tous) {
    if (e === ici) continue;
    const r = e.getBoundingClientRect();
    if (!visible(r)) continue;
    if (horizontal) {
      // À gauche et à droite, on reste sur la même ligne.
      const commun = Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top);
      if (commun < Math.min(a.height, r.height) * 0.3) continue;
      const d = sens === 'droite' ? r.left - a.left : a.left - r.left;
      if (d > 1) cand.push([d, e]);
    } else {
      const d = sens === 'bas' ? r.top - a.bottom : a.top - r.bottom;
      if (d > -Math.min(a.height, r.height) * 0.4 && (sens === 'bas' ? r.top > a.top + 2 : r.top < a.top - 2)) cand.push([d, e, r]);
    }
  }
  if (!cand.length) return false;
  if (horizontal) { cand.sort((x, y) => x[0] - y[0]); viser(cand[0][1], !repete); return true; }
  // En haut et en bas : la ligne la plus proche, puis l'élément le plus aligné.
  const pres = Math.min(...cand.map((c) => c[0])), centre = a.left + a.width / 2;
  const ligne = cand.filter((c) => c[0] <= pres + 30);
  ligne.sort((x, y) => Math.abs(x[2].left + x[2].width / 2 - centre) - Math.abs(y[2].left + y[2].width / 2 - centre));
  const rang = ligne[0][1].closest('.rangee'), garde = rang?.querySelector('.vu-ici');
  viser(garde && rang !== ici.closest('.rangee') ? garde : ligne[0][1], !repete);
  return true;
}

// Chaque rangée se souvient de l'affiche où on l'a quittée.
document.addEventListener('focusin', (ev) => {
  const rang = ev.target.closest('.rangee');
  if (!rang || !ev.target.closest('.bande')) return;
  rang.querySelector('.vu-ici')?.classList.remove('vu-ici');
  ev.target.classList.add('vu-ici');
});

const SENS = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' };
export function ecouter(retour) {
  document.addEventListener('keydown', (ev) => {
    if (document.querySelector('.lecteur') && !document.querySelector('.panneau')) return; // le lecteur a ses propres touches
    const sens = SENS[ev.key], champ = /^(INPUT|TEXTAREA)$/.test(ev.target.tagName);
    if (sens) {
      if (champ && (sens === 'gauche' || sens === 'droite') && ev.target.value) return;
      if (deplacer(sens, ev.repeat)) { ev.preventDefault(); document.documentElement.classList.add('fleches'); }
    } else if (ev.key === 'Escape' && retour()) ev.preventDefault();
  });
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('fleches'));
}
