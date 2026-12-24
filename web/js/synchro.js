/* Synchronisation entre appareils par un dépôt GitHub privé appartenant à l'utilisateur.
   Chaque appareil n'écrit que ses propres fichiers dans etat/ et lit ceux des autres : pas de conflit possible. */
import { etat, fusionner, garder, reglages, regler, reprendre } from './memoire.js';

export const DEPOT = 'hood-vision-donnees';
const API = 'https://api.github.com';

export class ErreurSynchro extends Error {}

async function gh(chemin, { jeton = reglages.jeton, methode = 'GET', corps, brut = false } = {}) {
  const r = await fetch(API + chemin, {
    method: methode, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + jeton, Accept: brut ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: corps && JSON.stringify(corps),
  });
  if (r.status === 404) return null;
  if (r.status === 401) throw new ErreurSynchro('Clé de synchronisation refusée. Elle a peut-être expiré.');
  if (r.status === 409 || r.status === 422) return { conflit: true };
  if (!r.ok) throw new ErreurSynchro(`GitHub refuse l'accès (code ${r.status}). Vérifie que la clé autorise « Contents : Read and write ».`);
  return brut ? r.text() : r.json();
}

const enB64 = (t) => { const o = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(s); };

const shas = {};
async function ecrire(fichier, texte, message) {
  const chemin = `/repos/${reglages.depot}/contents/${fichier}`;
  for (let essai = 0; essai < 3; essai++) {
    if (!(fichier in shas)) shas[fichier] = (await gh(chemin))?.sha || '';
    const r = await gh(chemin, { methode: 'PUT', corps: { message, content: enB64(texte), ...(shas[fichier] && { sha: shas[fichier] }) } });
    if (r && !r.conflit) { shas[fichier] = r.content.sha; return; }
    if (!r) throw new ErreurSynchro('Dépôt introuvable. Vérifie que la clé donne accès à ' + reglages.depot + '.');
    delete shas[fichier];
  }
}

// Vérifie la clé et trouve le dépôt. Refuse un dépôt public : la playlist y serait visible de tous.
export async function relier(jeton) {
  const moi = await gh('/user', { jeton });
  const d = moi && await gh(`/repos/${moi.login}/${DEPOT}`, { jeton });
  if (!d) throw new ErreurSynchro(`Dépôt « ${DEPOT} » introuvable. Crée-le en privé sur GitHub, puis donne-lui accès dans la clé.`);
  if (!d.private) throw new ErreurSynchro(`Le dépôt « ${DEPOT} » est public. Passe-le en privé avant de continuer.`);
  regler({ jeton, depot: d.full_name });
}

export const reliee = () => !!(reglages.jeton && reglages.depot);
export const fichierEtat = () => `etat/${reglages.appareilId}.json`;

const lus = {};
let enCours = null;
export function recevoir() { return enCours ||= _recevoir().finally(() => { enCours = null; }); }
async function _recevoir() {
  if (!reliee()) return false;
  const liste = await gh(`/repos/${reglages.depot}/contents/etat`);
  let neuf = false;
  await Promise.all((Array.isArray(liste) ? liste : []).filter((x) => x.name.endsWith('.json') && lus[x.path] !== x.sha).map(async (x) => {
    const t = await gh(`/repos/${reglages.depot}/git/blobs/${x.sha}`, { brut: true });
    if (x.path === fichierEtat()) shas[x.path] = x.sha;
    lus[x.path] = x.sha;
    try { neuf = fusionner(JSON.parse(t)) || neuf; } catch { /* fichier abîmé : on l'ignore */ }
  }));
  return neuf;
}

let dernierEnvoi = '';
export async function envoyer() {
  if (!reliee()) return;
  const t = JSON.stringify(etat);
  if (t === dernierEnvoi) return;
  await ecrire(fichierEtat(), t, 'Reprise de lecture');
  dernierEnvoi = t;
}

// Réglages communs : lien de la playlist et clé TMDB, pour ne les saisir qu'une fois.
export async function recevoirReglages() {
  const t = await gh(`/repos/${reglages.depot}/contents/reglages.json`, { brut: true });
  try { return JSON.parse(t); } catch { return null; }
}
export const envoyerReglages = () => reliee() && ecrire('reglages.json', JSON.stringify({ playlist: reglages.playlist || '', tmdb: reglages.tmdb || '' }), 'Réglages');

/* Copie de la playlist : le site web ne peut pas toujours lire le lien d'origine (le serveur doit l'autoriser),
   alors que l'app télé le peut toujours. Elle la dépose donc ici. */
export async function recevoirPlaylist() { return reliee() ? gh(`/repos/${reglages.depot}/contents/playlist.m3u`, { brut: true }) : null; }
export async function envoyerPlaylist(texte) {
  if (!reliee() || (await reprendre('divers', 'playlist-envoyee')) === texte) return;
  await ecrire('playlist.m3u', texte, 'Playlist');
  garder('divers', 'playlist-envoyee', texte);
}
