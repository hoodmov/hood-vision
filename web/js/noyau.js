// Playlist : lecture du M3U et tri en films et séries. Aucune dépendance au navigateur.

const ATTRIBUT = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
const L = '(?<![\\p{L}\\p{N}])'; // début de mot, accents compris
const F = '(?![\\p{L}\\p{N}])';
const SERIE = [
  new RegExp(`^(.*?)[\\s._\\-–([]*${L}S(\\d{1,2})[\\s._\\-]*[EÉ]P?(\\d{1,3})${F}[)\\]]?(.*)$`, 'iu'),
  new RegExp(`^(.*?)[\\s._\\-–([]*${L}(\\d{1,2})x(\\d{2,3})${F}[)\\]]?(.*)$`, 'iu'),
  new RegExp(`^(.*?)[\\s._\\-–([]*${L}Saison\\s*(\\d{1,2})${F}.*?[ÉE]pisode\\s*(\\d{1,3})${F}[)\\]]?(.*)$`, 'iu'),
];
// Étiquettes techniques de nom de fichier : le titre s'arrête à la première.
const TECHNIQUE = new RegExp('[\\s._\\-[(|]+(?:2160p|1080p|720p|576p|480p|4k|uhd|hdr(?:10)?|sdr|x26[45]|h\\.?26[45]|hevc|' +
  'blu-?ray|bdrip|brrip|web-?(?:dl|rip)|hdtv|dvdrip|multi|vostfr|truefrench|vff|vfq|vf|vo|remux|aac|e?ac3|dts|10bits?)' + F + '.*$', 'iu');
const PREFIXE = /^\s*[[|(]?\s*(?:FR|VF|VO|VOSTFR|MULTI)\s*[\])|]?\s*[-:|]\s*/i;
const ANNEE_PAR = /[\s._]*[([]((?:19|20)\d{2})[)\]]/g;
const ANNEE_NUE = /(?<=.)[\s._-]+((?:19|20)\d{2})(?=$|[\s._-])/g;
const EXTENSION = /\.(mkv|mp4|m4v|mov|avi|webm|ts|m2ts|mpg|mpeg|wmv|flv)$/i;

export const plat = (t) => (t || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

function propre(t) {
  t = t.trim();
  if (!t.includes(' ') && ((t.match(/\./g) || []).length > 1 || t.includes('_'))) t = t.replace(/[._]+/g, ' ');
  return t.replace(/\s{2,}/g, ' ').replace(/^[\s\-–_.|:]+|[\s\-–_.|:]+$/g, '');
}

const dernier = (re, t) => { let m = null; for (const x of t.matchAll(re)) m = x; return m && m.index > 0 ? m : null; };

export function titreAnnee(brut) {
  let t = brut.replace(PREFIXE, ''), annee = null;
  let m = dernier(ANNEE_PAR, t);
  if (m) { annee = +m[1]; t = t.slice(0, m.index); }
  else {
    const coupe = t.replace(TECHNIQUE, '');
    m = dernier(ANNEE_NUE, coupe);
    if (m) { annee = +m[1]; t = coupe.slice(0, m.index); }
  }
  return [propre(t.replace(TECHNIQUE, '')) || propre(brut) || 'Sans titre', annee];
}

// Empreinte courte et stable (FNV-1a sur 53 bits), suffisante pour distinguer des titres.
export function empreinte(t) {
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
    b ^= b >>> 15;
  }
  return a.toString(36) + (b >>> 0).toString(36);
}

const dossier = (u) => { try { return decodeURIComponent(new URL(u).pathname.split('/').pop()); } catch { return u.split('/').pop(); } };

// Ce qui distingue deux fichiers du même film : définition et langue.
const MARQUES = [[/2160p|\b4k\b|uhd/i, '4K'], [/1080p/i, '1080p'], [/720p/i, '720p'], [/vostfr/i, 'VOSTFR'], [/\bmulti\b/i, 'Multi'], [/\bvf[fq2]?\b|truefrench/i, 'VF']];
const marques = (nom) => MARQUES.filter(([re]) => re.test(nom)).map(([, l]) => l).join(' ');

export function analyser(texte, base = '') {
  const entrees = [];
  let ignorees = 0, info = null, groupeCourant = '';
  for (let ligne of texte.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    ligne = ligne.trim();
    if (!ligne) continue;
    if (/^#EXTINF:/i.test(ligne)) {
      const at = {};
      for (const [, k, v] of ligne.matchAll(ATTRIBUT)) at[k.toLowerCase()] = v.trim();
      const reste = ligne.replace(ATTRIBUT, ''), v = reste.indexOf(',');
      info = { at, nom: (v >= 0 ? reste.slice(v + 1).trim() : '') || at['tvg-name'] || '' };
      continue;
    }
    if (/^#EXTGRP:/i.test(ligne)) { groupeCourant = ligne.slice(8).trim(); continue; }
    if (ligne[0] === '#') continue;
    const { at, nom: brut } = info || { at: {}, nom: '' };
    info = null;
    let url = ligne;
    if (!url.includes('://') && base) { try { url = new URL(ligne, base).href; } catch { /* adresse relative illisible */ } }
    if (!/^https?:\/\//i.test(url)) { ignorees++; continue; } // seules les vidéos en ligne sont gardées
    const fichier = dossier(url);
    const nom = (brut || fichier).replace(EXTENSION, '');
    const logo = at['tvg-logo'] || '';
    const e = { url, groupe: at['group-title'] || groupeCourant, logo: /^https?:\/\//i.test(logo) ? logo : '',
      ext: ((fichier.match(EXTENSION) || [])[1] || '').toLowerCase(), marque: marques(nom + ' ' + fichier) };
    const m = SERIE.map((re) => nom.match(re)).find((x) => x && propre(x[1]));
    if (m) {
      const [serie, annee] = titreAnnee(m[1]);
      Object.assign(e, { type: 'episode', serie, annee, saison: +m[2], episode: +m[3], titre: propre((' ' + m[4]).replace(TECHNIQUE, '')) });
    } else {
      const [titre, annee] = titreAnnee(nom);
      Object.assign(e, { type: 'film', titre, annee });
    }
    entrees.push(e);
  }
  return { entrees, ignorees };
}

/* Une « fiche » est un film ou une série. Un « titre lisible » est un film ou un épisode.
   Les identifiants viennent du nom, jamais de l'adresse : la reprise survit à un changement de lien ou de fichier. */
export class Bibliotheque {
  constructor(entrees = []) {
    const films = new Map(), series = new Map();
    entrees.forEach((e, rang) => {
      const version = { url: e.url, ext: e.ext, marque: e.marque, ...(e.plex && { plex: e.plex }) };
      if (e.type === 'film') {
        const cle = plat(e.titre) + '|' + (e.annee || '');
        const deja = films.get(cle);
        if (deja) { deja.versions.push(version); deja.logo ||= e.logo; deja.tmdb ||= e.tmdb || 0; return; }
        const f = { id: 'f' + empreinte(cle), type: 'film', tmdb: e.tmdb || 0, titre: e.titre, annee: e.annee, groupe: e.groupe, logo: e.logo, rang, versions: [version] };
        f.fiche = f;
        films.set(cle, f);
        return;
      }
      const cle = plat(e.serie) || e.serie;
      let s = series.get(cle);
      if (!s) series.set(cle, s = { id: 's' + empreinte(cle), type: 'serie', titre: e.serie, annee: e.annee, groupe: e.groupe, logo: '', rang, episodes: [], par: new Map() });
      s.logo ||= e.logo; s.annee ||= e.annee; s.tmdb ||= e.tmdb || 0;
      const id = `${s.id}x${e.saison}x${e.episode}`;
      const deja = s.par.get(id);
      if (deja) { deja.versions.push(version); return; }
      const ep = { id, type: 'episode', saison: e.saison, episode: e.episode, titre: e.titre, versions: [version], fiche: s };
      s.par.set(id, ep);
      s.episodes.push(ep);
    });
    this.films = [...films.values()];
    this.series = [...series.values()];
    for (const s of this.series) s.episodes.sort((a, b) => a.saison - b.saison || a.episode - b.episode);
    this.toutes = [...this.films, ...this.series];
    this.fiches = new Map(this.toutes.map((f) => [f.id, f]));
    this.lisibles = new Map([...this.films, ...this.series.flatMap((s) => s.episodes)].map((t) => [t.id, t]));
  }
  get vide() { return !this.fiches.size; }
  suivants(t) {
    if (t?.type !== 'episode') return [];
    const l = t.fiche.episodes;
    return l.slice(l.indexOf(t) + 1);
  }
}

export function duree(s) {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${Math.max(1, m)} min`;
}
export function horloge(s) {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}
