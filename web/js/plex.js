/* Plex : les films d'un serveur que son propriétaire partage avec le compte de l'utilisateur.
   L'utilisateur relie son propre compte avec un code à saisir sur plex.tv/link ; Hood Vision ne voit jamais son mot de passe. */
import { reglages, regler } from './memoire.js';

const entetes = () => ({
  Accept: 'application/json', 'X-Plex-Product': 'Hood Vision', 'X-Plex-Version': '1.0', 'X-Plex-Platform': window.Tele ? 'Android' : 'Web',
  'X-Plex-Client-Identifier': 'hood-vision-' + reglages.appareilId, 'X-Plex-Device-Name': 'Hood Vision ' + (reglages.appareil || ''),
  ...(reglages.plexJeton && { 'X-Plex-Token': reglages.plexJeton }),
});
async function plex(url, options = {}, delai = 20000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), delai);
  try {
    const r = await fetch(url, { ...options, headers: { ...entetes(), ...options.headers }, signal: c.signal });
    if (r.status === 401) throw new Error('Plex refuse l’accès. Relie ton compte à nouveau.');
    if (!r.ok) throw new Error('Plex ne répond pas (code ' + r.status + ').');
    return await r.json();
  } finally { clearTimeout(t); }
}

export const demanderCode = () => plex('https://plex.tv/api/v2/pins', { method: 'POST' }); // { id, code }
export async function codeValide(id) {
  const { authToken } = await plex('https://plex.tv/api/v2/pins/' + id);
  if (authToken) regler({ plexJeton: authToken });
  return !!authToken;
}
export const delier = () => regler({ plexJeton: '' });

export async function serveurs() {
  const r = await plex('https://plex.tv/api/v2/resources?includeHttps=1&includeRelay=1');
  return r.filter((s) => (s.provides || '').split(',').includes('server'));
}

// Garde la première adresse qui répond : réseau local, puis connexion directe, puis relais Plex.
async function joindre(s) {
  const jeton = s.accessToken, rang = (c) => (c.relay ? 2 : c.local ? 0 : 1);
  for (const n of [0, 1, 2]) {
    const essais = s.connections.filter((c) => rang(c) === n).map(async (c) => {
      await plex(c.uri + '/identity', { headers: { 'X-Plex-Token': jeton } }, 5000);
      return c.uri;
    });
    try { if (essais.length) return { uri: await Promise.any(essais), jeton, nom: s.name }; } catch { /* aucune adresse de ce type */ }
  }
  throw new Error(`Le serveur Plex « ${s.name} » est éteint ou injoignable.`);
}

async function contenu({ uri, jeton }, cle, type) {
  const r = [], pas = 500;
  for (let debut = 0; ; debut += pas) {
    const { MediaContainer: m } = await plex(`${uri}/library/sections/${cle}/all?type=${type}&includeGuids=1&X-Plex-Container-Start=${debut}&X-Plex-Container-Size=${pas}`, { headers: { 'X-Plex-Token': jeton } }, 60000);
    r.push(...(m.Metadata || []));
    if (!m.Metadata?.length || r.length >= (m.totalSize ?? m.size ?? 0)) return r;
  }
}

const tmdb = (m) => +((m.Guid || []).find((g) => g.id?.startsWith('tmdb://'))?.id.slice(7)) || 0;
const definition = (d) => ({ '4k': '4K', 1080: '1080p', 720: '720p' }[d] || '');

export async function cataloguer() {
  const entrees = [], pannes = [];
  for (const s of await serveurs()) {
    try {
      const lien = await joindre(s);
      const { MediaContainer: sections } = await plex(lien.uri + '/library/sections', { headers: { 'X-Plex-Token': lien.jeton } });
      const versions = (m, commun) => (m.Media || []).filter((x) => x.Part?.[0]?.key).map((x) => ({
        ...commun, url: `${lien.uri}${x.Part[0].key}?X-Plex-Token=${lien.jeton}`, ext: x.container || '',
        marque: ['Plex', definition(x.videoResolution)].filter(Boolean).join(' '), groupe: '', plex: lien.nom, logo: '',
      }));
      for (const d of sections.Directory || []) {
        if (d.type === 'movie') for (const m of await contenu(lien, d.key, 1)) entrees.push(...versions(m, { type: 'film', titre: m.title, annee: m.year || null, tmdb: tmdb(m) }));
        if (d.type === 'show') {
          const ids = new Map((await contenu(lien, d.key, 2)).map((m) => [m.ratingKey, m]));
          for (const m of await contenu(lien, d.key, 4)) {
            const serie = ids.get(m.grandparentRatingKey);
            if (m.parentIndex > 0) entrees.push(...versions(m, { type: 'episode', serie: m.grandparentTitle, annee: serie?.year || null, tmdb: serie ? tmdb(serie) : 0, saison: m.parentIndex, episode: m.index, titre: m.title }));
          }
        }
      }
    } catch (e) { pannes.push(e.message); }
  }
  return { entrees, pannes };
}
