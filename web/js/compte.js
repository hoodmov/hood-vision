/* Compte : tous les réglages, chiffrés avec un code privé, pour ne les saisir qu'une fois.
   Le fichier chiffré est public (un gist) : un nouvel appareil doit pouvoir le lire avant d'être connecté.
   C'est le code qui le protège. Il est donc tiré au hasard et long (80 bits) : un code court ou choisi
   à la main pourrait être deviné par un ordinateur qui les essaie tous. */
import { reglages, regler } from './memoire.js';

const PROPRIETAIRE = 'hoodmov', FICHIER = 'hood-vision-compte.json', TOURS = 600000;
const LETTRES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sans I, L, O, U : pas de confusion à la lecture
const CHAMPS = ['jeton', 'depot', 'playlist', 'tmdb', 'plexJeton'];

export const nettoyer = (c) => c.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
export const presenter = (c) => nettoyer(c).match(/.{1,4}/g)?.join('-') || '';
const tirer = () => [...crypto.getRandomValues(new Uint8Array(16))].map((n) => LETTRES[n & 31]).join('');
const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o)));
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

async function cle(code, sel) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: TOURS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function gist(chemin, methode = 'GET', corps = null, jeton = '') {
  const r = await fetch('https://api.github.com' + chemin, { method: methode, cache: 'no-store', body: corps && JSON.stringify(corps),
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(jeton && { Authorization: 'Bearer ' + jeton }) } });
  if (r.ok) return r.json();
  if (jeton && (r.status === 403 || r.status === 404)) throw new Error('Ta clé GitHub ne permet pas de créer le code privé. Ajoute-lui la permission « Gists : Read and write », puis enregistre à nouveau.');
  if (r.status === 403 || r.status === 429) throw new Error('Trop d’essais. Attends une heure avant de recommencer.');
  throw new Error(`GitHub ne répond pas (code ${r.status}). Réessaie dans un instant.`);
}
const chercher = async (jeton) => (await gist(jeton ? '/gists?per_page=100' : `/users/${PROPRIETAIRE}/gists?per_page=100`, 'GET', null, jeton)).find((g) => g.files[FICHIER]);

// Enregistre les réglages actuels. Le code est créé la première fois, puis ne change plus.
export async function enregistrer() {
  const code = reglages.code || tirer(), sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const clair = JSON.stringify(Object.fromEntries(CHAMPS.map((c) => [c, reglages[c] || ''])));
  const texte = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(code, sel), new TextEncoder().encode(clair));
  const files = { [FICHIER]: { content: JSON.stringify({ v: 1, sel: b64(sel), iv: b64(iv), texte: b64(texte) }) } };
  const deja = await chercher(reglages.jeton);
  await gist(deja ? '/gists/' + deja.id : '/gists', deja ? 'PATCH' : 'POST', deja ? { files } : { public: true, description: 'Hood Vision, réglages chiffrés', files }, reglages.jeton);
  regler({ code });
}

export async function connecter(saisi) {
  const code = nettoyer(saisi);
  if (code.length !== 16) throw new Error('Le code privé compte 16 lettres et chiffres.');
  const g = await chercher('');
  if (!g) throw new Error('Aucun compte enregistré. Fais d’abord la première mise en route sur un appareil.');
  const d = JSON.parse((await gist('/gists/' + g.id)).files[FICHIER].content);
  let clair;
  try { clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(d.iv) }, await cle(code, deB64(d.sel)), deB64(d.texte)); } catch { throw new Error('Code incorrect. Vérifie chaque caractère.'); }
  regler({ ...JSON.parse(new TextDecoder().decode(clair)), code });
}
