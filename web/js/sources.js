// Rassemble les films : la playlist M3U d'un côté, Plex de l'autre.
import { analyser, Bibliotheque } from './noyau.js';
import { garder, reglages, regler, reprendre } from './memoire.js';
import * as plex from './plex.js';
import { playlistExemple } from './exemple.js';
import * as synchro from './synchro.js';

const tele = window.Tele;
const attentes = new Map();
window.surTele = (id, ok, valeur) => { const a = attentes.get(id); attentes.delete(id); if (a) ok ? a.ok(valeur) : a.non(new Error(valeur)); };
export const natif = (methode, ...args) => new Promise((ok, non) => { const id = Math.random().toString(36).slice(2); attentes.set(id, { ok, non }); tele[methode](id, ...args); });

async function telecharger(lien) {
  if (tele) { // l'app télé télécharge elle-même : aucune restriction de navigateur
    const chemin = await natif('telecharger', lien);
    return (await fetch(chemin, { cache: 'no-store' })).text();
  }
  const r = await fetch(lien, { cache: 'no-store' });
  if (!r.ok) throw new Error('Le serveur de la playlist répond par une erreur (code ' + r.status + ').');
  return r.text();
}
const valide = (t) => { if (!/#EXTINF|^https?:/im.test(t || '')) throw new Error('Ce lien ne donne pas une playlist M3U.'); return t; };

let entreesM3U = [], entreesPlex = [];
export const compte = { ignorees: 0, m3u: 0, plex: 0 };
function assembler() {
  Object.assign(compte, { m3u: entreesM3U.length, plex: entreesPlex.length });
  return new Bibliotheque([...entreesM3U, ...entreesPlex]);
}
function lireM3U(texte) {
  const { entrees, ignorees } = analyser(texte, reglages.playlist);
  entreesM3U = entrees;
  compte.ignorees = ignorees;
}

// Démarrage immédiat avec ce que l'appareil a déjà.
export async function depuisMemoire() {
  if (reglages.exemple) { lireM3U(playlistExemple()); return assembler(); }
  const t = await reprendre('divers', 'playlist');
  if (t) lireM3U(t);
  entreesPlex = (reglages.plexJeton && await reprendre('divers', 'plex')) || [];
  return assembler();
}

export async function actualiser() {
  if (reglages.exemple) return { bib: await depuisMemoire(), pannes: [] };
  const pannes = [];
  if (reglages.playlist) {
    let t = null;
    try { t = valide(await telecharger(reglages.playlist)); } catch (e) {
      try { t = valide(await synchro.recevoirPlaylist()); } catch { pannes.push(e instanceof TypeError ? 'BLOCAGE' : e.message); }
    }
    if (t) {
      lireM3U(t);
      await garder('divers', 'playlist', t);
      synchro.envoyerPlaylist(t).catch(() => {});
    }
  } else if (synchro.reliee()) {
    const t = await synchro.recevoirPlaylist().catch(() => null); // playlist importée en fichier sur un autre appareil
    if (t) { lireM3U(t); await garder('divers', 'playlist', t); }
  }
  if (reglages.plexJeton) {
    try {
      const r = await plex.cataloguer();
      if (r.entrees.length || !r.pannes.length) { entreesPlex = r.entrees; await garder('divers', 'plex', entreesPlex); }
      pannes.push(...r.pannes);
    } catch (e) { pannes.push(e.message); }
  } else entreesPlex = [];
  regler({ maj: Date.now() });
  return { bib: assembler(), pannes };
}

export async function importer(texte) {
  valide(texte);
  regler({ playlist: '' });
  lireM3U(texte);
  await garder('divers', 'playlist', texte);
  synchro.envoyerPlaylist(texte).catch(() => {});
  return assembler();
}
