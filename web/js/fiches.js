// Fiches des films et séries, et tops, depuis l'API officielle de TMDB (themoviedb.org), en français.
import { plat } from './noyau.js';
import { etat, garder, reglages, reprendre, toutReprendre } from './memoire.js';

const API = 'https://api.themoviedb.org/3/';
export const image = (chemin, taille) => (chemin ? (chemin.startsWith('/') ? `https://image.tmdb.org/t/p/${taille}${chemin}` : chemin) : '');

export class ErreurCle extends Error {}

const JOUR = 864e5;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export async function appeler(chemin, params = {}, cle = reglages.tmdb) {
  const u = new URL(API + chemin);
  for (const [k, v] of Object.entries({ language: 'fr-FR', ...params })) if (v !== '' && v != null) u.searchParams.set(k, v);
  const options = { headers: { accept: 'application/json' } };
  // TMDB donne deux clés : une courte (v3) et un long jeton (v4). Les deux marchent.
  if (cle.length > 40) options.headers.Authorization = 'Bearer ' + cle; else u.searchParams.set('api_key', cle);
  for (let essai = 0; ; essai++) {
    let r;
    try { r = await fetch(u, options); } catch (e) { if (essai >= 2) throw e; await attendre(1500 * (essai + 1)); continue; }
    if (r.ok) return r.json();
    if (r.status === 401) throw new ErreurCle('Clé TMDB refusée. Vérifie-la dans les réglages.');
    if (r.status === 404) return null;
    if (essai >= 4) throw new Error('TMDB ne répond pas (code ' + r.status + ').');
    await attendre((+r.headers.get('retry-after') || essai + 1) * 1000);
  }
}

// Choisit le bon résultat : titre identique d'abord, puis année proche, puis notoriété.
export function meilleur(resultats, titre, annee) {
  const cherche = plat(titre);
  let choix = null, haut = -1;
  resultats.forEach((r, rang) => {
    const noms = [r.title, r.original_title, r.name, r.original_name].filter(Boolean).map(plat);
    const an = +(r.release_date || r.first_air_date || '').slice(0, 4) || null;
    let n = 0;
    if (noms.includes(cherche)) n += 60;
    else if (noms.some((x) => x && (x.startsWith(cherche + ' ') || cherche.startsWith(x + ' ')))) n += 30;
    else if (noms.some((x) => x && (x.includes(cherche) || cherche.includes(x)))) n += 15;
    if (annee && an) n += an === annee ? 35 : Math.abs(an - annee) === 1 ? 20 : -25;
    n += Math.min(12, Math.log10(1 + (r.vote_count || 0)) * 3) - rang * 0.5;
    if (n > haut) { haut = n; choix = r; }
  });
  return haut >= 20 ? choix : null;
}

const genre = (n) => ({ 'Science-Fiction': 'Science-fiction', 'Science-Fiction & Fantastique': 'Science-fiction', 'Action & Adventure': 'Action', 'War & Politics': 'Guerre' }[n] || n);

export function condenser(d, type) {
  const equipe = d.credits?.crew || [];
  const real = type === 'film' ? equipe.filter((c) => c.job === 'Director') : (d.created_by || []);
  const uniques = [...new Map(real.map((c) => [c.id, { id: c.id, n: c.name, ph: c.profile_path || '' }])).values()];
  return {
    tmdb: d.id, titre: d.title || d.name || '', original: d.original_title || d.original_name || '',
    date: d.release_date || d.first_air_date || '', synopsis: d.overview || '', accroche: d.tagline || '',
    affiche: d.poster_path || '', fond: d.backdrop_path || '',
    note: Math.round((d.vote_average || 0) * 10) / 10, votes: d.vote_count || 0,
    genres: [...new Set((d.genres || []).map((g) => genre(g.name)))],
    duree: d.runtime || d.episode_run_time?.[0] || 0, saisons: d.number_of_seasons || 0,
    real: uniques.slice(0, 4),
    acteurs: (d.credits?.cast || []).slice(0, 12).map((c) => ({ id: c.id, n: c.name, r: c.character || '', ph: c.profile_path || '' })),
  };
}

export class Fiches {
  constructor() { this.par = new Map(); this.surChange = () => {}; this.surProgres = () => {}; this.erreur = ''; this.reste = 0; }
  async ouvrir() { this.par = await toutReprendre('fiches'); }
  de(f) { return this.par.get(f.id)?.f || null; }

  async trouver(f) {
    const force = etat.corrections[f.id]?.t || f.tmdb;
    const genreApi = f.type === 'film' ? 'movie' : 'tv';
    let id = force;
    if (!id) {
      const champ = f.type === 'film' ? 'year' : 'first_air_date_year';
      let r = await appeler('search/' + genreApi, { query: f.titre, include_adult: 'false', [champ]: f.annee || '' });
      let m = meilleur(r?.results || [], f.titre, f.annee);
      if (!m && f.annee) { r = await appeler('search/' + genreApi, { query: f.titre, include_adult: 'false' }); m = meilleur(r?.results || [], f.titre, f.annee); }
      if (!m) return null;
      id = m.id;
    }
    const d = await appeler(`${genreApi}/${id}`, { append_to_response: 'credits' });
    if (!d) return null;
    if (!d.overview) d.overview = (await appeler(`${genreApi}/${id}`, { language: 'en-US' }))?.overview || '';
    return condenser(d, f.type);
  }

  async mettreAJour(f) {
    const fiche = await this.trouver(f), v = { f: fiche, quand: Date.now(), force: etat.corrections[f.id]?.t || 0 };
    this.par.set(f.id, v);
    garder('fiches', f.id, v);
    this.surChange(f);
    return fiche;
  }

  aFaire(f) {
    const v = this.par.get(f.id);
    if (!v) return true;
    if ((etat.corrections[f.id]?.t || 0) !== v.force) return true;
    const age = Date.now() - v.quand;
    if (!v.f) return age > 7 * JOUR;
    const recent = v.f.date && Date.now() - Date.parse(v.f.date) < 180 * JOUR; // les notes des nouveautés bougent vite
    return age > (recent ? 7 : 60) * JOUR;
  }

  // Remplit les fiches manquantes en arrière-plan, quelques-unes à la fois.
  async completer(liste) {
    if (!reglages.tmdb || this.occupe) return;
    this.occupe = true; this.erreur = '';
    const file = liste.filter((f) => this.aFaire(f)).sort((a, b) => !!this.par.get(a.id) - !!this.par.get(b.id));
    this.reste = this.total = file.length;
    let echecs = 0;
    const ouvrier = async () => {
      while (file.length && !this.erreur) {
        const f = file.shift();
        try { await this.mettreAJour(f); echecs = 0; } catch (e) {
          if (e instanceof ErreurCle) this.erreur = e.message;
          else if (++echecs > 8) this.erreur = 'Connexion perdue avec TMDB. Les fiches reprendront au prochain démarrage.';
        }
        this.reste = file.length;
        this.surProgres();
      }
    };
    await Promise.all(Array.from({ length: 5 }, ouvrier));
    this.reste = 0; this.occupe = false;
    this.surProgres(true);
  }

  async saison(f, n) {
    const m = this.de(f);
    if (!m || !reglages.tmdb) return null;
    const k = `saison-${m.tmdb}-${n}`, garde = await reprendre('divers', k);
    if (garde && Date.now() - garde.quand < 14 * JOUR) return garde.ep;
    try {
      const d = await appeler(`tv/${m.tmdb}/season/${n}`);
      const ep = Object.fromEntries((d?.episodes || []).map((e) => [e.episode_number, { t: e.name, s: e.overview, i: e.still_path, d: e.runtime, n: e.vote_average }]));
      garder('divers', k, { ep, quand: Date.now() });
      return ep;
    } catch { return garde?.ep || null; }
  }
}

// --- tops -------------------------------------------------------------------
const TOPS = [
  ['tendances', 'Tendances de la semaine', 'film', 'trending/movie/week', 3],
  ['affiche', 'Au cinéma en ce moment', 'film', 'movie/now_playing', 3],
  ['notes', 'Les films les mieux notés', 'film', 'movie/top_rated', 10],
  ['seriestendances', 'Séries tendances', 'serie', 'trending/tv/week', 3],
  ['seriesnotes', 'Les séries les mieux notées', 'serie', 'tv/top_rated', 10],
];

export async function chargerTops(force = false) {
  const garde = await reprendre('divers', 'tops');
  if (!reglages.tmdb || (!force && garde && Date.now() - garde.quand < JOUR / 2)) return garde;
  try {
    const listes = await Promise.all(TOPS.map(async ([id, nom, type, chemin, pages]) => {
      const r = await Promise.all(Array.from({ length: pages }, (_, i) => appeler(chemin, { page: i + 1, region: 'FR' })));
      const vus = new Set();
      return { id, nom, type, titres: r.flatMap((x) => x?.results || []).filter((x) => !vus.has(x.id) && vus.add(x.id))
        .map((x) => ({ tmdb: x.id, titre: x.title || x.name, date: x.release_date || x.first_air_date || '', affiche: x.poster_path || '', note: Math.round((x.vote_average || 0) * 10) / 10 })) };
    }));
    const v = { listes, quand: Date.now() };
    garder('divers', 'tops', v);
    return v;
  } catch { return garde; }
}

// Note pondérée : un 10/10 avec trois votes ne passe pas devant un 8,5 avec dix mille votes.
export const poids = (m) => (m && m.votes ? (m.votes * m.note + 300 * 6.4) / (m.votes + 300) : 0);
