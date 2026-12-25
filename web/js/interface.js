import { analyser, Bibliotheque, duree, plat } from './noyau.js';
import { composer, palette } from './affiche.js';
import { dansListe, enCours, etat, fusionner, noter, noterPosition, position, reglages, regler, surEtat, toutEffacer, vu } from './memoire.js';
import { appeler, chargerTops, Fiches, image, poids } from './fiches.js';
import { avis, h, icone, nombre } from './outils.js';
import { boutonsVLC, lisibleIci, ouvrirLecteur } from './lecteur.js';
import { ecouter, viser } from './touches.js';
import * as sources from './sources.js';
import * as synchro from './synchro.js';
import * as plex from './plex.js';
import * as compte from './compte.js';

const DEMO = window.HOODVISION_DEMO;
const TELE = !!window.Tele || DEMO?.tele;
document.documentElement.classList.toggle('tele', !!TELE);
const page = document.getElementById('page');

let bib = null, tops = null;
const fiches = new Fiches();
const M = (f) => fiches.de(f);
const titreDe = (f) => M(f)?.titre || f.titre;
const anneeDe = (f) => +(M(f)?.date || '').slice(0, 4) || f.annee || 0;
const noteDe = (f) => (M(f)?.votes ? M(f).note : 0);
const genresDe = (f) => M(f)?.genres || (f.groupe ? [f.groupe] : []);
const lien = (f) => `#${f.type}-${f.id}`;
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// --- images ------------------------------------------------------------------
function photo(src, classe, secours) {
  const i = h('img', { class: classe, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
  i.addEventListener('error', () => { i.remove(); secours?.(); });
  i.src = src;
  return i;
}
function affiche(f, taille = 'w342') {
  const b = h('div', { class: 'affiche' }), src = image(M(f)?.affiche, taille) || f.logo;
  const typo = () => b.append(composer(titreDe(f), anneeDe(f) || '', DEMO?.couleurs?.(f)));
  if (src) b.append(photo(src, '', typo)); else typo();
  b.append(h('i', { class: 'reflet' }));
  return b;
}
function fond(f, taille = 'w1280') {
  const b = h('div', { class: 'fond' }), src = image(M(f)?.fond, taille);
  const [c1, c2] = DEMO?.couleurs?.(f) || palette(titreDe(f));
  b.style.setProperty('--c1', c1); b.style.setProperty('--c2', c2);
  if (src) b.append(photo(src, ''));
  return b;
}

// --- morceaux d'interface ------------------------------------------------------
const etoile = (n) => n > 0 && h('span', { class: 'note' }, icone('etoile'), nombre(n));
function infos(f) {
  const m = M(f), a = anneeDe(f);
  return h('p', { class: 'infos' }, etoile(noteDe(f)), a > 0 && h('span', {}, a),
    f.type === 'film' ? m?.duree > 0 && h('span', {}, duree(m.duree * 60)) : h('span', {}, saisons(f)),
    genresDe(f).slice(0, 3).map((g) => h('span', {}, g)));
}
/* Relevé de la fiche : chiffres en points, graduations et repère. */
function releve(f, pos) {
  const m = M(f), n = noteDe(f), a = anneeDe(f);
  const case_ = (nom, valeur, unite, jauge) => h('div', { class: 'case' }, h('span', {}, nom), h('strong', {}, valeur, unite && h('small', {}, unite)), jauge);
  const regle = (genre, part) => { const b = h('i', { class: genre }); b.style.setProperty('--p', Math.max(0, Math.min(1, part))); return b; };
  const l = [n > 0 && case_('Note', nombre(n), '/10', regle('graduations', n / 10)),
    f.type === 'film' ? m?.duree > 0 && case_(pos ? 'Reste' : 'Durée', pos ? Math.max(1, Math.round((pos.d - pos.p) / 60)) : m.duree, 'min', pos && regle('trait', pos.p / pos.d))
      : case_('Épisodes', f.episodes.length, saisons(f), regle('trait', f.episodes.filter((e) => vu(e.id)).length / f.episodes.length)),
    a > 0 && case_('Année', a, '')].filter(Boolean);
  return l.length > 0 && h('div', { class: 'releve' }, l);
}
const saisons = (s) => { const n = new Set(s.episodes.map((e) => e.saison)).size; return n + (n > 1 ? ' saisons' : ' saison'); };
const jauge = (x) => { const b = h('div', { class: 'jauge' }, h('i')); b.firstChild.style.width = Math.min(100, x.p / x.d * 100) + '%'; return b; };

function tuile(f, { legende = false, rang = 0 } = {}) {
  const x = f.type === 'film' && position(f.id), a = affiche(f);
  if (x) a.append(jauge(x));
  return h('a', { class: 'tuile' + (rang ? ' classee' : ''), href: lien(f), 'data-id': f.id, 'aria-label': titreDe(f) },
    rang > 0 && h('b', { class: 'rang', 'aria-hidden': 'true' }, rang), a,
    legende && h('span', { class: 'legende' }, h('strong', {}, titreDe(f)), h('span', {}, etoile(noteDe(f)), anneeDe(f) || '')));
}
function tuileReprise({ t, p, d, a }) {
  const f = t.fiche;
  const quoi = t.type === 'episode' ? `S${t.saison} É${t.episode}` : '';
  return h('button', { class: 'reprise', 'data-id': f.id, 'data-lisible': t.id, onclick: () => lire(t), 'aria-label': 'Reprendre ' + titreDe(f) },
    h('div', { class: 'vue' }, fond(f, 'w780'), h('span', { class: 'jouer' }, icone('lecture')), d > 0 && jauge({ p, d })),
    h('strong', {}, titreDe(f)),
    h('span', {}, [quoi, p > 0 ? `reste ${duree(d - p)}` : 'épisode suivant'].filter(Boolean).join(', ') + (a && a !== reglages.appareil ? ` (${a})` : '')));
}
function rangee(titre, enfants, options = {}) {
  if (!enfants.length) return null;
  return h('section', { class: 'rangee ' + (options.classe || '') },
    h('h2', {}, titre, options.lien && h('a', { href: options.lien, class: 'tout' }, 'Tout voir')),
    h('div', { class: 'bande' }, enfants));
}

function panneau(titre, contenu) {
  const avant = document.activeElement;
  const boite = h('div', { class: 'panneau', role: 'dialog', 'aria-label': titre },
    h('div', { class: 'voile', onclick: () => fermer() }),
    h('div', { class: 'feuille' }, h('header', {}, h('h2', {}, titre), h('button', { class: 'rond', 'aria-label': 'Fermer', onclick: () => fermer() }, icone('croix'))), contenu));
  const fermer = boite.fermer = () => { boite.remove(); avant?.isConnected && avant.focus({ preventScroll: true }); };
  document.body.append(boite);
  viser(boite.querySelector('[data-premier]') || boite.querySelector('.feuille .choix button, .feuille input, .feuille button'));
  return boite;
}
function choisir(titre, options, actuel, faire) {
  const liste = h('div', { class: 'choix' });
  const remplir = (q = '') => {
    const cle = plat(q);
    liste.replaceChildren(...options.filter((o) => !cle || plat(o.l).includes(cle)).slice(0, 200).map((o) => h('button', {
      'aria-pressed': String(o.v === actuel), 'data-premier': o.v === actuel, onclick: () => { p.fermer(); faire(o.v, o.l); } },
    h('span', {}, o.l), o.n != null && h('small', {}, o.n), o.v === actuel && icone('coche'))));
  };
  remplir();
  const p = panneau(titre, [options.length > 25 && h('input', { type: 'search', placeholder: 'Chercher', 'aria-label': 'Chercher dans la liste', oninput: (e) => remplir(e.target.value) }), liste]);
}

// --- lecture --------------------------------------------------------------------
async function lire(t, { debut, version = 0 } = {}) {
  const f = t.fiche, x = position(t.id), depart = debut ?? Math.max(0, (x?.p || 0) - 5);
  const sous = (e) => (e.type === 'episode' ? `S${e.saison} É${e.episode}${e.titre ? ' ' + e.titre : ''}` : '');
  const apres = bib.suivants(t);
  if (window.Tele && !reglages.exemple) {
    const file = [t, ...apres.slice(0, 40)].map((e, i) => ({ id: e.id, titre: titreDe(f), sous: sous(e), url: e.versions[i ? 0 : version].url }));
    window.Tele.jouer(JSON.stringify({ file, debut: depart, depot: reglages.depot || '', jeton: reglages.jeton || '', fichier: `etat/${reglages.appareilId}-lecture.json`, appareil: reglages.appareil || '' }));
    return;
  }
  if (reglages.exemple) { avis('Film d’exemple, sans vidéo. Ajoute ta playlist dans les réglages.'); return; }
  const v = t.versions[version];
  const suivant = apres[0] && { lire: () => lire(apres[0], { debut: 0 }) };
  if (DEMO) { ouvrirLecteur({ titre: titreDe(f), sousTitre: sous(t) || 'Vidéo de démonstration', url: DEMO.video, boucle: true, suivant, surFermer: () => afficher(true) }); return; }
  if (!lisibleIci(v)) {
    panneau('Ouvrir dans VLC', h('div', { class: 'texte' },
      h('p', {}, `Ce fichier${v.ext ? ' ' + v.ext.toUpperCase() : ''} ne se lit pas dans un navigateur. VLC, gratuit, lit tous les formats, avec le choix de la langue et des sous-titres.`),
      ...boutonsVLC(v.url, titreDe(f)), h('p', { class: 'doux' }, 'La position de lecture n’est pas récupérée depuis VLC.')));
    return;
  }
  ouvrirLecteur({ id: t.id, titre: titreDe(f), sousTitre: sous(t), url: v.url, debut: depart, suivant, surFermer: () => afficher(true), surEnvoi: () => synchro.envoyer().catch(() => {}) });
}

// --- accueil ----------------------------------------------------------------------
const possedees = () => new Map(bib.toutes.filter((f) => M(f)).map((f) => [f.type + M(f).tmdb, f]));
const classees = (l) => l.filter((f) => noteDe(f)).sort((a, b) => poids(M(b)) - poids(M(a)));

function rangeesAccueil() {
  const r = [], miennes = possedees();
  const reprises = enCours(bib);
  r.push(rangee('Reprendre la lecture', reprises.slice(0, 20).map(tuileReprise), { classe: 'large' }));
  const liste = Object.entries(etat.liste).filter(([, v]) => v.o).sort((a, b) => b[1].m - a[1].m).map(([id]) => bib.fiches.get(id)).filter(Boolean);
  r.push(rangee('Ma liste', liste.slice(0, 20).map((f) => tuile(f)), { lien: '#liste' }));
  const tendance = (tops?.listes || []).filter((t) => /tendances/.test(t.id)).flatMap((t) => t.titres.map((x) => miennes.get(t.type + x.tmdb))).filter(Boolean);
  if (tendance.length > 2) r.push(rangee('Tendances de la semaine dans ta playlist', tendance.slice(0, 10).map((f, i) => tuile(f, { rang: i + 1 })), { classe: 'classement', lien: '#tops' }));
  const recents = bib.films.filter((f) => M(f)?.date && Date.parse(M(f).date) < Date.now()).sort((a, b) => M(b).date.localeCompare(M(a).date));
  r.push(rangee('Dernières sorties', recents.slice(0, 20).map((f) => tuile(f)), { lien: '#films' }));
  r.push(rangee('Les mieux notés', classees(bib.films).slice(0, 20).map((f) => tuile(f))));
  r.push(rangee('Séries', (classees(bib.series).length ? classees(bib.series) : bib.series).slice(0, 20).map((f) => tuile(f)), { lien: '#series' }));
  const par = new Map();
  for (const f of bib.films) for (const g of genresDe(f)) par.set(g, [...(par.get(g) || []), f]);
  for (const [g, l] of [...par].filter(([, l]) => l.length > 3).sort((a, b) => b[1].length - a[1].length).slice(0, 8)) {
    r.push(rangee(g, (classees(l).length ? classees(l) : l).slice(0, 20).map((f) => tuile(f))));
  }
  if (r.filter(Boolean).length < 3) r.push(rangee('Films', bib.films.slice(0, 20).map((f) => tuile(f)), { lien: '#films' }));
  return r.filter(Boolean);
}

function heros(f, reprise) {
  const m = M(f), t = reprise?.t || (f.type === 'film' ? f : f.episodes[0]);
  return h('section', { class: 'heros' }, fond(f),
    h('div', { class: 'dire' }, h('h1', {}, titreDe(f)), infos(f), m?.synopsis && h('p', { class: 'synopsis' }, m.synopsis),
      TELE && m?.real.length > 0 && h('p', { class: 'credit' }, `De ${m.real.map((p) => p.n).join(', ')}` + (m.acteurs.length ? `, avec ${m.acteurs.slice(0, 2).map((p) => p.n).join(' et ')}` : '')),
      !TELE && h('div', { class: 'actions' },
        h('button', { class: 'premier', onclick: () => lire(t) }, icone('lecture'), reprise?.p > 0 ? `Reprendre, reste ${duree(reprise.d - reprise.p)}` : 'Lecture'),
        h('a', { class: 'second', href: lien(f) }, icone('info'), 'Plus d’infos'))));
}

function accueil() {
  const reprises = enCours(bib);
  const une = reprises[0]?.t.fiche || classees(bib.films)[new Date().getDate() % Math.max(1, Math.min(10, classees(bib.films).length))] || bib.toutes[0];
  const rangees = rangeesAccueil();
  if (!TELE) return h('div', { class: 'accueil' }, heros(une, reprises[0]), rangees);
  // Télé : l'aperçu du haut suit l'affiche sélectionnée, les rangées défilent dessous.
  const haut = h('div', { class: 'apercu' }, heros(une, reprises[0])), bas = h('div', { class: 'rangees-tele' }, rangees);
  let attente, montre = une.id;
  bas.addEventListener('focusin', (e) => {
    const f = bib.fiches.get(e.target.closest('[data-id]')?.dataset.id);
    clearTimeout(attente);
    if (f && f.id !== montre) attente = setTimeout(() => { montre = f.id; haut.replaceChildren(heros(f)); }, 180);
  });
  bas.querySelector('.bande > *')?.setAttribute('data-premier', '');
  return h('div', { class: 'accueil' }, haut, bas);
}

// --- grilles, tris et filtres --------------------------------------------------------
const filtres = { film: { tri: 'ajout' }, serie: { tri: 'ajout' } };
const TRIS = [['ajout', 'Ordre de la playlist'], ['recent', 'Plus récents'], ['ancien', 'Plus anciens'], ['note', 'Mieux notés'], ['titre', 'Titre, de A à Z'], ['real', 'Réalisateur, de A à Z'], ['court', 'Plus courts']];
const ordre = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true });
const sansArticle = (t) => t.replace(/^(le|la|les|l'|l’|the|un|une)\s*/i, '');

function filtrer(liste, f) {
  const r = liste.filter((x) => {
    const m = M(x), a = anneeDe(x);
    return (!f.genre || genresDe(x).includes(f.genre)) && (!f.annee || (f.annee < 0 ? Math.floor(a / 10) * 10 === -f.annee : a === f.annee)) &&
      (!f.note || noteDe(x) >= f.note) && (!f.real || m?.real.some((p) => p.id === f.real)) && (!f.acteur || m?.acteurs.some((p) => p.id === f.acteur));
  });
  const nom = (x) => M(x)?.real[0]?.n.split(' ').pop() || '\uFFFF';
  const tris = { recent: (a, b) => (M(b)?.date || String(anneeDe(b))).localeCompare(M(a)?.date || String(anneeDe(a))), ancien: (a, b) => (anneeDe(a) || 9999) - (anneeDe(b) || 9999), note: (a, b) => poids(M(b)) - poids(M(a)),
    titre: (a, b) => ordre(sansArticle(titreDe(a)), sansArticle(titreDe(b))), real: (a, b) => ordre(nom(a), nom(b)) || anneeDe(a) - anneeDe(b), court: (a, b) => (M(a)?.duree || 999) - (M(b)?.duree || 999) };
  return tris[f.tri] ? r.sort(tris[f.tri]) : r;
}
function compter(liste, cle) {
  const n = new Map();
  for (const f of liste) for (const [v, l] of cle(f)) { const o = n.get(v) || { v, l, n: 0 }; o.n++; n.set(v, o); }
  return [...n.values()];
}
const gens = (liste, champ) => compter(liste, (f) => (M(f)?.[champ] || []).map((p) => [p.id, p.n])).sort((a, b) => b.n - a.n || ordre(a.l, b.l));

function grille(liste, vide) {
  const g = h('div', { class: 'grille' });
  if (!liste.length) return h('p', { class: 'vide' }, vide);
  let i = 0;
  const suite = () => { g.append(...liste.slice(i, i += 48).map((f) => tuile(f, { legende: true }))); if (i < liste.length) guet.observe(g.lastElementChild); };
  const guet = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { guet.disconnect(); suite(); } }, { rootMargin: '900px' });
  suite();
  return g;
}

function catalogue(type) {
  const liste = type === 'film' ? bib.films : bib.series, f = filtres[type];
  const boite = h('div', { class: 'catalogue' });
  const dessiner = (garde) => {
    const r = filtrer(liste, f), refaire = (k) => (v, l) => { f[k] = v || undefined; f['nom' + k] = l; dessiner(k); };
    const bouton = (k, texte, options) => h('button', { class: 'filtre', 'data-k': k, 'aria-pressed': String(!!f[k] && k !== 'tri'), onclick: () => choisir(texte, k === 'tri' ? options() : [{ v: undefined, l: 'Tous' }, ...options()], f[k], refaire(k)) },
      k === 'tri' ? TRIS.find((t) => t[0] === f.tri)[1] : f[k] ? f['nom' + k] : texte, icone('bas'));
    const annees = () => {
      const l = liste.map(anneeDe).filter(Boolean), dec = compter(l, (a) => [[-Math.floor(a / 10) * 10, `Années ${Math.floor(a / 10) * 10}`]]).sort((a, b) => a.v - b.v);
      return [...dec, ...compter(l, (a) => [[a, String(a)]]).sort((a, b) => b.v - a.v)];
    };
    const actif = ['genre', 'annee', 'note', 'real', 'acteur'].some((k) => f[k]);
    boite.replaceChildren(
      h('div', { class: 'tete' }, h('h1', {}, type === 'film' ? 'Films' : 'Séries'), h('span', {}, `${r.length.toLocaleString('fr-FR')} ${r.length > 1 ? 'titres' : 'titre'}`)),
      h('div', { class: 'filtres', role: 'toolbar', 'aria-label': 'Trier et filtrer' },
        bouton('tri', 'Trier', () => TRIS.filter((t) => type === 'film' || t[0] !== 'court').map(([v, l]) => ({ v, l }))),
        bouton('genre', 'Genre', () => compter(liste, (x) => genresDe(x).map((g) => [g, g])).sort((a, b) => ordre(a.l, b.l))),
        bouton('annee', 'Année', annees),
        bouton('note', 'Note', () => [9, 8.5, 8, 7.5, 7, 6, 5].map((v) => ({ v, l: `${nombre(v)} et plus`, n: liste.filter((x) => noteDe(x) >= v).length }))),
        bouton('real', type === 'film' ? 'Réalisateur' : 'Créateur', () => gens(liste, 'real')),
        bouton('acteur', 'Acteur', () => gens(liste, 'acteurs')),
        actif && h('button', { class: 'filtre effacer', onclick: () => { for (const k of ['genre', 'annee', 'note', 'real', 'acteur']) delete f[k]; dessiner('tri'); } }, icone('croix'), 'Effacer les filtres')),
      grille(r, 'Aucun titre avec ces filtres. Enlève-en un pour élargir.'));
    if (garde) viser(boite.querySelector(`[data-k="${garde}"]`));
  };
  dessiner();
  return boite;
}

// --- tops ---------------------------------------------------------------------------
function pageTops() {
  const miennes = possedees();
  const seul = !!reglages.topsMiens;
  const contenu = (tops?.listes || []).map((t) => {
    let l = t.titres.map((x, i) => ({ x, i, f: miennes.get(t.type + x.tmdb) }));
    if (seul) l = l.filter((o) => o.f);
    return rangee(t.nom, l.slice(0, 40).map(({ x, i, f }) => {
      if (f) return tuile(f, { rang: i + 1 });
      const b = h('div', { class: 'affiche' }), typo = () => b.append(composer(x.titre, x.date.slice(0, 4), DEMO?.couleurs?.({ titre: x.titre })));
      if (x.affiche) b.append(photo(image(x.affiche, 'w342'), '', typo)); else typo();
      b.append(h('i', { class: 'reflet' }));
      return h('button', { class: 'tuile classee absente', 'aria-label': x.titre + ', pas dans ta playlist', onclick: () => avis(`${x.titre} n’est pas dans ta playlist.`) }, h('b', { class: 'rang', 'aria-hidden': 'true' }, i + 1), b, h('span', { class: 'manque' }, 'Pas dans ta playlist'));
    }), { classe: 'classement' });
  }).filter(Boolean);
  return h('div', { class: 'tops' }, h('div', { class: 'tete' }, h('h1', {}, 'Tops'), tops && h('span', {}, 'Actualisés ' + ilya(tops.quand))),
    h('div', { class: 'filtres' }, h('button', { class: 'filtre', 'aria-pressed': String(!seul), 'data-premier': true, onclick: () => { regler({ topsMiens: false }); afficher(true); } }, 'Tous les titres'),
      h('button', { class: 'filtre', 'aria-pressed': String(seul), onclick: () => { regler({ topsMiens: true }); afficher(true); } }, 'Seulement ma playlist')),
    contenu.length ? contenu : h('p', { class: 'vide' }, reglages.tmdb || DEMO ? 'Aucun titre de ces tops n’est dans ta playlist pour l’instant.' : 'Ajoute ta clé TMDB dans les réglages pour afficher les tops.'));
}
function ilya(quand) {
  const m = Math.round((Date.now() - quand) / 6e4);
  if (m < 2) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return 'le ' + new Date(quand).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

// --- fiche ----------------------------------------------------------------------------
const personne = (p, role) => h('a', { class: 'personne', href: '#personne-' + p.id }, h('span', { class: 'tete-ronde' }, p.n.split(' ').map((x) => x[0]).slice(0, 2).join(''), p.ph && photo(image(p.ph, 'w185'), '')), h('span', {}, h('strong', {}, p.n), role && h('small', {}, role)));

function fiche(f) {
  const m = M(f), film = f.type === 'film';
  const encours = enCours(bib).find((x) => x.t.fiche === f);
  const t = encours?.t || (film ? f : f.episodes.find((e) => !vu(e.id)) || f.episodes[0]);
  const pos = position(t.id);
  let version = 0;
  const nomVersion = (v, i) => v.marque || `Fichier ${i + 1}`;
  const boutonVersion = t.versions.length > 1 && h('button', { class: 'second', onclick: () => choisir('Version', t.versions.map((v, i) => ({ v: i, l: nomVersion(v, i) })), version, (v) => { version = v; boutonVersion.firstChild.textContent = nomVersion(t.versions[v], v); }) }, nomVersion(t.versions[0], 0), icone('bas'));
  const boutonListe = h('button', { class: 'second', 'aria-pressed': String(dansListe(f.id)), onclick: () => { noter('liste', f.id, { o: dansListe(f.id) ? 0 : 1 }); boutonListe.replaceWith(neufListe()); synchro.envoyer().catch(() => {}); } });
  const neufListe = () => { boutonListe.setAttribute('aria-pressed', String(dansListe(f.id))); boutonListe.replaceChildren(icone(dansListe(f.id) ? 'coche' : 'plus'), 'Ma liste'); return boutonListe; };
  const quoi = film ? '' : ` S${t.saison} É${t.episode}`;
  const memes = m?.real.length ? (film ? bib.films : bib.series).filter((x) => x !== f && M(x)?.real.some((p) => m.real.some((q) => q.id === p.id))) : [];
  const proches = m ? (film ? bib.films : bib.series).filter((x) => x !== f && !memes.includes(x) && genresDe(x).filter((g) => m.genres.includes(g)).length >= Math.min(2, m.genres.length)).sort((a, b) => poids(M(b)) - poids(M(a))) : [];
  return h('article', { class: 'fiche' }, fond(f),
    h('div', { class: 'corps' },
      h('div', { class: 'cote' }, affiche(f, 'w500')),
      h('div', { class: 'dire' }, h('h1', {}, titreDe(f)), m?.original && plat(m.original) !== plat(titreDe(f)) && h('p', { class: 'original' }, m.original), genresDe(f).length > 0 && h('p', { class: 'infos' }, genresDe(f).slice(0, 4).map((g) => h('span', {}, g))),
        h('div', { class: 'actions' },
          h('button', { class: 'premier', 'data-premier': true, onclick: () => lire(t, { version }) }, icone('lecture'), pos ? `Reprendre${quoi}, reste ${duree(pos.d - pos.p)}` : 'Lecture' + quoi),
          pos && h('button', { class: 'second', onclick: () => lire(t, { debut: 0, version }) }, 'Depuis le début'), neufListe(), boutonVersion),
        m?.synopsis && h('p', { class: 'synopsis' }, m.synopsis),
        !m && h('p', { class: 'doux' }, reglages.tmdb ? 'Aucune fiche trouvée pour ce titre.' : 'Ajoute ta clé TMDB dans les réglages pour afficher les infos et l’affiche.'),
        m?.real.length > 0 && h('p', { class: 'credit' }, film ? 'Réalisation : ' : 'Création : ', m.real.flatMap((p, i) => [i ? ', ' : '', h('a', { href: '#personne-' + p.id }, p.n)])),
        releve(f, film ? pos : null))),
    !film && episodes(f, t),
    m?.acteurs.length > 0 && rangee('Avec', m.acteurs.map((p) => personne(p, p.r)), { classe: 'gens' }),
    rangee(film ? `${m?.real.length > 1 ? 'Des mêmes réalisateurs' : 'Du même réalisateur'}` : 'Des mêmes créateurs', memes.slice(0, 20).map((x) => tuile(x))),
    rangee('Dans le même genre', proches.slice(0, 20).map((x) => tuile(x))),
    (reglages.tmdb || DEMO) && h('p', { class: 'pied' }, h('button', { class: 'texte-bouton', onclick: () => corriger(f) }, 'Ce n’est pas le bon titre ? Corriger la fiche')));
}

function episodes(s, courant) {
  const numeros = [...new Set(s.episodes.map((e) => e.saison))];
  const boite = h('section', { class: 'episodes' });
  const dessiner = async (n, vise) => {
    const cartes = s.episodes.filter((e) => e.saison === n).map((e) => {
      const x = position(e.id), lig = h('button', { class: 'episode' + (vu(e.id) ? ' vu' : ''), onclick: () => lire(e) }, h('span', { class: 'num' }, e.episode),
        h('span', { class: 'quoi' }, h('strong', {}, e.titre || 'Épisode ' + e.episode), h('small', {})), x ? h('span', { class: 'etat' }, 'reste ' + duree(x.d - x.p), jauge(x)) : vu(e.id) && h('span', { class: 'etat' }, icone('coche'), 'Vu'));
      return [e, lig];
    });
    boite.replaceChildren(h('div', { class: 'filtres' }, numeros.map((k) => h('button', { class: 'filtre', 'aria-pressed': String(k === n), 'data-k': k, onclick: () => dessiner(k, true) }, k ? 'Saison ' + k : 'Hors saison'))), h('div', { class: 'liste' }, cartes.map((c) => c[1])));
    if (vise) viser(boite.querySelector(`[data-k="${n}"]`));
    const infosSaison = DEMO ? null : await fiches.saison(s, n);
    if (infosSaison) for (const [e, lig] of cartes) {
      const i = infosSaison[e.episode];
      if (!i) continue;
      if (i.t) lig.querySelector('strong').textContent = i.t;
      lig.querySelector('small').textContent = i.s || '';
    }
  };
  dessiner(courant?.saison ?? numeros[0]);
  return boite;
}

function corriger(f) {
  if (DEMO) { avis('Dans l’app, tu choisis ici la bonne fiche parmi les résultats de TMDB.'); return; }
  const liste = h('div', { class: 'choix' }), champ = h('input', { type: 'search', value: f.titre, 'aria-label': 'Titre à chercher', onchange: () => chercher() });
  const chercher = async () => {
    liste.replaceChildren(h('p', { class: 'doux' }, 'Recherche…'));
    try {
      const r = await appeler('search/' + (f.type === 'film' ? 'movie' : 'tv'), { query: champ.value, include_adult: 'false' });
      liste.replaceChildren(...(r?.results || []).slice(0, 12).map((x) => h('button', { onclick: async () => { p.fermer(); noter('corrections', f.id, { t: x.id }); await fiches.mettreAJour(f).catch(() => {}); synchro.envoyer().catch(() => {}); afficher(true); } },
        h('span', {}, x.title || x.name), h('small', {}, (x.release_date || x.first_air_date || '').slice(0, 4)))));
      if (!liste.children.length) liste.append(h('p', { class: 'doux' }, 'Aucun résultat. Essaie le titre original.'));
    } catch (e) { liste.replaceChildren(h('p', { class: 'doux' }, e.message)); }
  };
  const p = panneau('Corriger la fiche', [champ, liste]);
  chercher();
}

function pagePersonne(id) {
  const dans = (champ) => bib.toutes.filter((f) => M(f)?.[champ].some((p) => p.id === id));
  const reels = dans('real'), joues = dans('acteurs').filter((f) => !reels.includes(f));
  const p = [...reels, ...joues].flatMap((f) => [...M(f).real, ...M(f).acteurs]).find((x) => x.id === id);
  if (!p) return h('p', { class: 'vide' }, 'Personne introuvable dans ta playlist.');
  const tri = (l) => l.sort((a, b) => anneeDe(b) - anneeDe(a));
  return h('div', { class: 'catalogue' }, h('div', { class: 'tete' }, h('span', { class: 'tete-ronde grande' }, p.n.split(' ').map((x) => x[0]).slice(0, 2).join(''), p.ph && photo(image(p.ph, 'w185'), '')), h('h1', {}, p.n)),
    reels.length > 0 && [h('h2', {}, 'Réalisation'), grille(tri(reels))], joues.length > 0 && [h('h2', {}, 'À l’écran'), grille(tri(joues))]);
}

let cherche = '';
function recherche() {
  const res = h('div', {});
  const champ = h('input', { type: 'search', class: 'grand-champ', id: 'recherche', placeholder: 'Titre, acteur, réalisateur', 'aria-label': 'Chercher un titre, un acteur ou un réalisateur', value: cherche, 'data-premier': true, enterkeyhint: 'search' });
  const chercher = () => {
    cherche = champ.value;
    const q = plat(cherche);
    if (q.length < 2) { res.replaceChildren(h('p', { class: 'vide' }, 'Cherche parmi tes films et séries, par titre ou par nom.')); return; }
    const points = (f) => {
      const m = M(f), noms = [titreDe(f), f.titre, m?.original].filter(Boolean).map(plat);
      if (noms.some((n) => n.startsWith(q))) return 3;
      if (noms.some((n) => n.includes(q))) return 2;
      return m && [...m.real, ...m.acteurs].some((p) => plat(p.n).includes(q)) ? 1 : 0;
    };
    const l = bib.toutes.map((f) => [points(f), f]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || poids(M(b[1])) - poids(M(a[1]))).map((x) => x[1]);
    res.replaceChildren(grille(l, `Rien pour « ${cherche} » dans ta playlist.`));
  };
  let attente;
  champ.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(chercher, 160); });
  chercher();
  return h('div', { class: 'catalogue recherche' }, champ, res);
}

function maListe() {
  const l = Object.entries(etat.liste).filter(([, v]) => v.o).sort((a, b) => b[1].m - a[1].m).map(([id]) => bib.fiches.get(id)).filter(Boolean);
  return h('div', { class: 'catalogue' }, h('div', { class: 'tete' }, h('h1', {}, 'Ma liste')), grille(l, 'Ta liste est vide. Ouvre un film et touche « Ma liste » pour l’ajouter.'));
}

// --- réglages et première ouverture ------------------------------------------------------
function champ(id, etiquette, aide, attributs = {}) {
  return h('label', { class: 'champ', for: id }, h('strong', {}, etiquette), aide && h('span', {}, aide), h('input', { id, name: id, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...attributs }));
}
const TMDB_AIDE = 'Gratuite, sur themoviedb.org, rubrique Paramètres puis API. Elle sert aux affiches et aux infos.';
const JETON_AIDE = 'Une clé GitHub pour ton dépôt privé hood-vision-donnees, avec les permissions Contents et Gists. Elle crée ton code privé et partage la reprise de lecture.';

function formulaire(surFini) {
  const err = h('p', { class: 'erreur', role: 'alert', hidden: '' });
  const f = h('form', { class: 'formulaire', onsubmit: async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), envoi = e.submitter || f.querySelector('[type=submit]'), nom = envoi.textContent;
    err.hidden = true; envoi.disabled = true; envoi.textContent = 'Connexion…';
    try { await recevoirSaisie({ ...v, texte: await f.fichier.files[0]?.text() }); surFini(); } catch (x) { err.textContent = x.message; err.hidden = false; }
    envoi.disabled = false; envoi.textContent = nom;
  } },
  !synchro.reliee() && [h('h2', {}, 'J’ai déjà un code privé'),
    champ('code', 'Code privé', '16 lettres et chiffres. Il remplit tout le reste.', { placeholder: 'XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters' }),
    h('button', { class: 'premier seul', type: 'submit' }, 'Se connecter'), h('h2', {}, 'Première mise en route')],
  champ('playlist', 'Lien de ta playlist M3U', '', { type: 'url', inputmode: 'url', placeholder: 'https://…', value: reglages.playlist || '' }),
  h('label', { class: 'champ', for: 'fichier' }, h('strong', {}, 'Ou un fichier .m3u'), h('input', { id: 'fichier', name: 'fichier', type: 'file' })),
  champ('tmdb', 'Clé TMDB', TMDB_AIDE, { type: 'password', value: reglages.tmdb || '' }),
  champ('jeton', 'Clé de synchronisation', JETON_AIDE, { type: 'password', value: reglages.jeton || '' }),
  champ('appareil', 'Nom de cet appareil', '', { value: reglages.appareil || '', placeholder: 'Salon, Chambre, iPhone…' }),
  err, h('div', { class: 'actions' }, h('button', { class: 'premier', type: 'submit' }, 'Enregistrer'),
    h('button', { class: 'second', type: 'button', onclick: async () => { // les vraies affiches, sans playlist
      err.hidden = true;
      try {
        if (!f.tmdb.value.trim()) throw new Error('Ajoute d’abord ta clé TMDB : c’est elle qui donne accès aux affiches.');
        regler({ tmdb: f.tmdb.value.trim() });
        await appeler('configuration');
        regler({ exemple: true });
        await rafraichir();
        surFini();
      } catch (x) { err.textContent = x.message; err.hidden = false; }
    } }, 'Voir avec des films d’exemple')));
  return f;
}

// Reçoit les réglages, tapés ici ou envoyés depuis le téléphone vers la télé.
async function recevoirSaisie({ code = '', playlist = '', tmdb = '', jeton = '', appareil = '', texte = '' }) {
  regler({ exemple: false });
  if (appareil.trim()) regler({ appareil: appareil.trim() });
  if (code.trim()) await compte.connecter(code);
  else {
    if (jeton.trim() && jeton.trim() !== reglages.jeton) await synchro.relier(jeton.trim());
    const commun = synchro.reliee() ? await synchro.recevoirReglages() : null;
    regler({ playlist: playlist.trim() || (texte ? '' : commun?.playlist) || '', tmdb: tmdb.trim() || commun?.tmdb || '' });
    if (reglages.playlist && !/^https?:\/\//i.test(reglages.playlist)) throw new Error('Le lien de la playlist doit commencer par http:// ou https://');
    if (reglages.tmdb) await appeler('configuration');
    // Le compte est créé avant de lire la playlist : même si ce navigateur est bloqué, le code marche déjà sur la télé.
    if (synchro.reliee()) { await synchro.envoyerReglages(); await compte.enregistrer(); }
  }
  if (texte) bib = await sources.importer(texte);
  await rafraichir();
  if (bib.vide && !reglages.plexJeton) throw new Error('Aucun film trouvé. Vérifie le lien, ou importe le fichier .m3u.');
  if (synchro.reliee()) { await synchro.recevoir(); await synchro.envoyer(); }
  if (synchro.reliee() && !code.trim()) setTimeout(montrerCode, 400);
}
function montrerCode() {
  panneau('Ton code privé', h('div', { class: 'texte' }, h('p', { class: 'code' }, compte.presenter(reglages.code)),
    h('p', {}, 'Tape-le sur tes autres appareils : tout le reste se remplit tout seul. Garde-le dans tes mots de passe et ne le partage pas.'),
    h('button', { class: 'premier', 'data-premier': true, onclick: () => document.querySelector('.panneau').fermer() }, 'C’est noté')));
}

const blocage = () => 'Ton hébergement n’autorise pas ce site à lire la playlist. ' + (reglages.code
  ? `Ton compte est prêt quand même : ouvre l’app télé avec le code ${compte.presenter(reglages.code)}, elle transmettra la playlist ici.`
  : 'Ajoute ton lien dans l’app télé, ou importe le fichier .m3u.');
async function rafraichir() {
  if (synchro.reliee()) { // un lien changé sur un autre appareil arrive ici
    const commun = await synchro.recevoirReglages().catch(() => null);
    if (commun) regler({ playlist: commun.playlist, tmdb: commun.tmdb || reglages.tmdb });
  }
  const r = await sources.actualiser();
  bib = r.bib;
  if (r.pannes.length) { const t = r.pannes.map((p) => (p === 'BLOCAGE' ? blocage() : p)).join(' '); if (bib.vide) throw new Error(t); avis(t); }
  remplirFiches();
}

function bienvenue() {
  const boite = h('div', { class: 'bienvenue' }, h('img', { class: 'logo', src: 'titre.png?v=5', alt: 'hood vision', width: 136, height: 54 }));
  if (window.Tele) {
    const a = JSON.parse(window.Tele.reception());
    const suite = h('p', { class: 'doux', role: 'status' }, 'En attente de ton téléphone…');
    boite.append(h('div', { class: 'duo' }, h('div', {}, h('h1', {}, 'Connecte-toi avec ton téléphone'),
      h('ol', {}, h('li', {}, 'Vérifie que le téléphone est sur le même Wi-Fi que la télé.'), h('li', {}, 'Scanne le code avec l’appareil photo.'), h('li', {}, 'Entre ton code privé, ou le lien de ta playlist, puis envoie.')),
      h('p', {}, 'Sans appareil photo, ouvre cette adresse : ', h('strong', {}, a.adresse)), suite, h('button', { class: 'second', 'data-premier': true, onclick: () => boite.querySelector('.duo').replaceWith(formulaire(() => aller('accueil'))) }, 'Taper avec la télécommande')),
    h('div', { class: 'qr' }, codeQR(a.adresse))));
    window.surReception = async (json) => {
      suite.textContent = 'Reçu. Chargement de tes films…';
      try { await recevoirSaisie(JSON.parse(json)); aller('accueil'); } catch (e) { suite.textContent = e.message; suite.className = 'erreur'; }
    };
  } else boite.append(h('h1', {}, 'Connecte-toi'), formulaire(() => aller('accueil')));
  return boite;
}
function codeQR(texte) {
  const q = window.qrcode(0, 'M'); q.addData(texte); q.make();
  const n = q.getModuleCount(), c = h('canvas', { width: (n + 8) * 8, height: (n + 8) * 8, role: 'img', 'aria-label': 'Code à scanner' }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * 8, (i + 4) * 8, 8, 8);
  return c;
}

async function relierPlex(zone) {
  if (DEMO) { avis('Dans l’app, un code à 4 caractères s’affiche ici. Tu le tapes sur plex.tv/link.'); return; }
  try {
    const { id, code } = await plex.demanderCode();
    const suite = h('p', { class: 'doux', role: 'status' }, 'En attente de la validation…');
    zone.replaceChildren(h('p', {}, 'Sur ton téléphone, ouvre ', h('strong', {}, 'plex.tv/link'), ', connecte-toi à ton compte Plex et tape ce code :'), h('p', { class: 'code' }, code.toUpperCase()), suite);
    for (let i = 0; i < 300 && zone.isConnected; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      if (await plex.codeValide(id)) { if (synchro.reliee()) await compte.enregistrer().catch(() => {}); suite.textContent = 'Compte relié. Lecture du serveur…'; await rafraichir(); if (zone.isConnected) afficher(true); return; }
    }
  } catch (e) { zone.replaceChildren(h('p', { class: 'erreur' }, e.message)); }
}

function pageReglages() {
  const bloc = (titre, ...c) => h('section', { class: 'bloc' }, h('h2', {}, titre), c);
  const zonePlex = h('div', {});
  const trouvees = bib ? bib.toutes.filter((f) => M(f)).length : 0;
  const s = bib ? `${bib.films.length.toLocaleString('fr-FR')} films et ${bib.series.length.toLocaleString('fr-FR')} séries` : '';
  return h('div', { class: 'reglages' }, h('div', { class: 'tete' }, h('h1', {}, 'Réglages')),
    bloc('Playlist', h('p', {}, s, DEMO ? '' : `, vérifiée ${reglages.maj ? ilya(reglages.maj) : 'au prochain démarrage'}`, '.'), sources.compte.ignorees > 0 && h('p', { class: 'doux' }, `${sources.compte.ignorees} lignes sans adresse web ont été laissées de côté.`),
      h('div', { class: 'actions' }, h('button', { class: 'premier', 'data-premier': true, onclick: async (e) => { if (DEMO) return avis('Playlist à jour.'); e.target.disabled = true; try { await rafraichir(); avis('Playlist à jour.'); } catch (x) { avis(x.message); } afficher(true); } }, 'Actualiser'),
        h('button', { class: 'second', onclick: () => (DEMO ? avis('Dans l’app, tu colles ici le lien de ta playlist et tes clés.') : panneau('Playlist et clés', formulaire(() => { document.querySelector('.panneau')?.fermer(); afficher(true); }))) }, 'Modifier la playlist et les clés'))),
    bloc('Plex', h('p', {}, reglages.plexJeton ? `Compte relié, ${sources.compte.plex.toLocaleString('fr-FR')} vidéos ajoutées.` : 'Ajoute les films d’un serveur Plex partagé avec ton compte.'), zonePlex,
      h('div', { class: 'actions' }, reglages.plexJeton ? h('button', { class: 'second', onclick: async () => { plex.delier(); await rafraichir().catch(() => {}); afficher(true); } }, 'Délier ce compte') : h('button', { class: 'second', onclick: () => relierPlex(zonePlex) }, 'Relier mon compte Plex'))),
    bloc('Affiches et infos', h('p', {}, fiches.reste ? `Recherche des fiches : encore ${fiches.reste.toLocaleString('fr-FR')}.` : `${trouvees.toLocaleString('fr-FR')} fiches trouvées.`), fiches.erreur && h('p', { class: 'erreur' }, fiches.erreur),
      h('p', { class: 'doux' }, 'Fiches, images et notes fournies par TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.')),
    reglages.code && bloc('Code privé', h('p', {}, 'Il connecte tes autres appareils sans ressaisir les clés.'), h('div', { class: 'actions' }, h('button', { class: 'second', onclick: montrerCode }, 'Afficher le code'))),
    bloc('Reprise entre appareils', h('p', {}, synchro.reliee() || DEMO ? `Active. Cet appareil s’appelle « ${reglages.appareil || 'Sans nom'} ».` : 'Inactive. Ajoute une clé de synchronisation pour reprendre un film d’une pièce à l’autre.')),
    !DEMO && bloc('Tout effacer', h('p', {}, 'Retire la playlist, les clés et l’historique de cet appareil. Les autres appareils ne changent pas.'), h('div', { class: 'actions' }, h('button', { class: 'second', onclick: () => panneau('Tout effacer de cet appareil ?', h('div', { class: 'actions' }, h('button', { class: 'premier', onclick: async () => { await toutEffacer(); location.hash = ''; location.reload(); } }, 'Tout effacer'), h('button', { class: 'second', 'data-premier': true, onclick: () => document.querySelector('.panneau').fermer() }, 'Garder'))) }, 'Tout effacer'))));
}

// --- pages ------------------------------------------------------------------------------
const PAGES = { accueil, films: () => catalogue('film'), series: () => catalogue('serie'), tops: pageTops, liste: maListe, recherche, reglages: pageReglages };
const ONGLETS = [['accueil', 'Accueil', 'maison'], ['films', 'Films', 'film'], ['series', 'Séries', 'serie'], ['tops', 'Tops', 'top'], ['liste', 'Ma liste', 'plus'], ['recherche', 'Recherche', 'loupe'], ['reglages', 'Réglages', 'reglage']];
const route = () => decodeURIComponent(location.hash.slice(1)) || 'accueil';
const defile = () => (TELE ? page : document.scrollingElement); // sur la télé, seule la page défile
addEventListener('scroll', () => document.body.classList.toggle('descendu', defile().scrollTop > 6), { capture: true, passive: true });
const memoire = new Map();
let courante = '', rang = 0, enArriere = false; // rang : place de la page dans l'historique
export const aller = (r) => { if (route() === r) { afficher(); defile().scrollTop = 0; } else location.hash = r; };

function barre(r) {
  const l = ([id, nom, ic]) => h('a', { href: '#' + id, class: 'onglet o-' + id, 'aria-current': r === id ? 'page' : null, 'data-cle': 'nav-' + id }, icone(ic), h('span', {}, nom));
  return h('header', { class: 'barre' }, h('a', { class: 'logo', href: '#accueil', tabindex: TELE ? -1 : null, 'aria-label': 'Hood Vision, accueil' }, h('img', { src: 'titre.png?v=5', alt: '', width: 136, height: 54 })), h('nav', { 'aria-label': 'Menu' }, ONGLETS.map(l)));
}

export function afficher(garder = false) {
  const r = route(), entree = document.getElementById('barre');
  if (courante) memoire.set(courante, { y: defile().scrollTop, cle: cleDe(document.activeElement), bandes: [...page.querySelectorAll('.bande')].map((b) => b.scrollLeft) });
  const change = r !== courante;
  courante = r;
  const installe = bib && (!bib.vide || reglages.plexJeton);
  if (!installe && r !== 'reglages') { entree.replaceChildren(); page.replaceChildren(bienvenue()); }
  else {
    const [, genre, id] = r.match(/^(film|serie|personne)-(.+)$/) || [];
    const contenu = genre === 'personne' ? pagePersonne(+id) : genre ? (bib.fiches.get(id) ? fiche(bib.fiches.get(id)) : h('p', { class: 'vide' }, 'Ce titre n’est plus dans ta playlist.')) : (PAGES[r] || accueil)();
    entree.replaceChildren(barre(genre ? '' : r));
    page.replaceChildren(contenu);
    page.className = 'p-' + (genre || r);
  }
  const m = memoire.get(r), revient = garder || (change && enArriere);
  enArriere = false;
  if (m && revient) {
    page.querySelectorAll('.bande').forEach((b, i) => { b.scrollLeft = m.bandes[i] || 0; });
    defile().scrollTop = m.y;
  } else if (change) defile().scrollTop = 0;
  if (TELE) viser((revient && m?.cle && page.parentElement.querySelector(m.cle)) || page.querySelector('[data-premier]') || page.querySelector('.grille a, .bande > *, button, a, input'), false);
}
const cleDe = (e) => { if (!e || e === document.body) return ''; const l = e.dataset.lisible, i = e.dataset.id, k = e.dataset.cle; return l ? `[data-lisible="${l}"]` : i ? `[data-id="${i}"]` : k ? `[data-cle="${k}"]` : ''; };

addEventListener('hashchange', () => {
  document.querySelector('.panneau')?.remove();
  const n = history.state?.n;
  if (n == null) history.replaceState({ n: ++rang }, ''); else { enArriere = n < rang; rang = n; }
  afficher();
});

// Bouton Retour de la télécommande : ferme ce qui est ouvert, puis remonte. Rend faux quand il n'y a plus rien à fermer.
export function retour() {
  const p = document.querySelector('.panneau');
  if (p) { p.fermer(); return true; }
  const l = document.querySelector('.lecteur');
  if (l) { l.querySelector('.haut button').click(); return true; }
  if (route() === 'accueil' || !bib || bib.vide) return false;
  if (rang > 0) history.back(); else aller('accueil');
  return true;
}
window.hoodvisionRetour = retour;

// Les affiches se mettent à jour sur place quand leur fiche arrive.
fiches.surChange = (f) => {
  for (const e of page.querySelectorAll(`.tuile[data-id="${f.id}"]`)) {
    e.replaceChild(tuile(f).querySelector('.affiche'), e.querySelector('.affiche'));
    const l = e.querySelector('.legende');
    if (l) l.replaceChildren(h('strong', {}, titreDe(f)), h('span', {}, etoile(noteDe(f)), anneeDe(f) || ''));
  }
  if (route() === lien(f).slice(1)) afficher(true);
};
let dernierDessin = 0;
fiches.surProgres = (fini) => {
  const calme = !document.querySelector('.panneau,.lecteur');
  if (route() === 'accueil' && calme && (fini || Date.now() - dernierDessin > 25000)) { dernierDessin = Date.now(); afficher(true); }
};
async function remplirFiches() {
  if (DEMO) return;
  chargerTops().then((t) => { if (t && t !== tops) { tops = t; if (['accueil', 'tops'].includes(route())) afficher(true); } });
  await fiches.completer(bib.toutes);
}

// --- reprise entre appareils ------------------------------------------------------------
async function synchroniser() {
  if (DEMO) return;
  if (window.Tele) { // positions enregistrées par le lecteur natif
    try { fusionner({ progres: JSON.parse(window.Tele.progressions()) }); } catch { /* aucune */ }
  }
  if (!synchro.reliee()) return;
  try { await synchro.recevoir(); await synchro.envoyer(); } catch (e) { if (e instanceof synchro.ErreurSynchro) avis(e.message); }
}
surEtat((origine) => { if (origine === 'ailleurs' && bib && route() === 'accueil' && !document.querySelector('.lecteur,.panneau')) afficher(true); });
window.surReprise = synchroniser;
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') synchroniser(); });
setInterval(() => { if (document.visibilityState === 'visible' && !document.querySelector('.lecteur')) synchroniser(); }, 60000);

async function demarrer() {
  history.replaceState({ n: 0 }, '');
  ecouter(retour);
  if (DEMO) { ({ bib, tops } = DEMO.preparer({ fiches, Bibliotheque, analyser, noterPosition, noter, regler, etat })); afficher(); return; }
  if (window.Tele && !reglages.appareil) regler({ appareil: window.Tele.nomAppareil() });
  await fiches.ouvrir();
  bib = await sources.depuisMemoire();
  afficher();
  if (bib.vide && !reglages.playlist && !reglages.plexJeton && !synchro.reliee()) return;
  await synchroniser();
  try { await rafraichir(); } catch (e) { avis(e.message); }
  afficher(true);
}
demarrer();
