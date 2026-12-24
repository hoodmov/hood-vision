// Lecteur du site (iPhone, Mac, ordinateur). Sur la télé, c'est le lecteur natif de l'app qui prend le relais.
import { horloge } from './noyau.js';
import { noterPosition } from './memoire.js';
import { h, icone } from './outils.js';

const SAUT = 10;

export function ouvrirLecteur({ titre, sousTitre, url, id, debut = 0, suivant, surFermer, surEnvoi, boucle }) {
  const v = h('video', { playsinline: '', autoplay: '', preload: 'auto', 'x-webkit-airplay': 'allow' });
  v.loop = !!boucle;
  const barre = h('input', { type: 'range', min: 0, max: 1000, value: 0, class: 'temps', 'aria-label': 'Position dans la vidéo' });
  const tGauche = h('span', {}, '0:00'), tDroite = h('span', {}, '');
  const bouton = (nom, texte, f, autres = {}) => h('button', { class: 'rond', 'aria-label': texte, title: texte, onclick: f, ...autres }, icone(nom));
  const lecture = bouton('pause', 'Pause', () => (v.paused ? v.play() : v.pause()), { class: 'rond grand' });
  const message = h('div', { class: 'message', hidden: '' });
  const plein = () => (document.fullscreenElement ? document.exitFullscreen() : boite.requestFullscreen ? boite.requestFullscreen().catch(() => {}) : v.webkitEnterFullscreen?.());
  const boite = h('div', { class: 'lecteur', tabindex: -1 }, v,
    h('div', { class: 'haut' }, bouton('retour', 'Fermer', () => fermer()), h('div', {}, h('strong', {}, titre), sousTitre && h('span', {}, sousTitre))),
    message,
    h('div', { class: 'bas' },
      h('div', { class: 'ligne' }, tGauche, barre, tDroite),
      h('div', { class: 'commandes' },
        h('div', { class: 'trio' }, bouton('recul', 'Reculer de 10 secondes', () => sauter(-SAUT)), lecture, bouton('avance', 'Avancer de 10 secondes', () => sauter(SAUT))),
        h('span', { class: 'ressort' }),
        suivant && h('button', { class: 'second', onclick: () => { fermer(true); suivant.lire(); } }, icone('suivant'), 'Épisode suivant'),
        window.WebKitPlaybackTargetAvailabilityEvent && bouton('airplay', 'AirPlay', () => v.webkitShowPlaybackTargetPicker()),
        bouton('plein', 'Plein écran', plein))));

  let cache, dernier = 0, envoi = 0, glisse = false, ferme = false;
  const montrer = () => { boite.classList.remove('calme'); clearTimeout(cache); cache = setTimeout(() => { if (!v.paused && !glisse) boite.classList.add('calme'); }, 3200); };
  const sauter = (s) => { v.currentTime = Math.max(0, Math.min((v.duration || 1e9) - 1, v.currentTime + s)); montrer(); };
  const sauver = () => { if (id && v.duration && Number.isFinite(v.duration) && !boucle) noterPosition(id, v.currentTime, v.duration); };
  const erreur = (t) => { message.replaceChildren(...t); message.hidden = false; };
  const touches = (ev) => {
    if (document.querySelector('.panneau')) return;
    const actions = { ' ': () => lecture.click(), k: () => lecture.click(), Enter: () => { if (ev.target === boite || ev.target === document.body) lecture.click(); else return false; },
      ArrowLeft: () => sauter(-SAUT), ArrowRight: () => sauter(SAUT), ArrowUp: () => { v.volume = Math.min(1, v.volume + 0.1); }, ArrowDown: () => { v.volume = Math.max(0, v.volume - 0.1); },
      f: plein, m: () => { v.muted = !v.muted; }, Escape: () => { if (!document.fullscreenElement) fermer(); } };
    const a = actions[ev.key];
    if (a && a() !== false) { ev.preventDefault(); ev.stopPropagation(); montrer(); }
  };
  function fermer(silence) {
    if (ferme) return;
    ferme = true;
    sauver();
    clearTimeout(cache);
    document.removeEventListener('keydown', touches, true);
    window.removeEventListener('pagehide', sauver);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    v.pause(); v.removeAttribute('src'); v.load();
    boite.remove();
    surEnvoi?.();
    if (!silence) surFermer?.();
  }

  v.addEventListener('loadedmetadata', () => { if (debut > 0 && debut < v.duration - 5) v.currentTime = debut; });
  v.addEventListener('timeupdate', () => {
    if (!glisse) { barre.value = v.duration ? v.currentTime / v.duration * 1000 : 0; barre.style.setProperty('--r', barre.value / 10 + '%'); }
    tGauche.textContent = horloge(v.currentTime);
    tDroite.textContent = v.duration ? '-' + horloge(v.duration - v.currentTime) : '';
    if (Date.now() - dernier > 8000) { dernier = Date.now(); sauver(); }
    if (Date.now() - envoi > 60000) { envoi = Date.now(); surEnvoi?.(); }
  });
  v.addEventListener('play', () => { lecture.replaceChildren(icone('pause')); lecture.setAttribute('aria-label', 'Pause'); montrer(); });
  v.addEventListener('pause', () => { lecture.replaceChildren(icone('lecture')); lecture.setAttribute('aria-label', 'Lecture'); montrer(); if (!ferme) { sauver(); surEnvoi?.(); } });
  v.addEventListener('waiting', () => boite.classList.add('attente'));
  v.addEventListener('playing', () => boite.classList.remove('attente'));
  v.addEventListener('ended', () => { sauver(); if (suivant) { fermer(true); suivant.lire(); } else fermer(); });
  v.addEventListener('error', () => { if (!ferme) erreur([h('strong', {}, 'Ce navigateur ne sait pas lire ce fichier.'), h('p', {}, 'Ouvre-le dans VLC, qui lit tous les formats.'), ...boutonsVLC(url, titre)]); });
  barre.addEventListener('input', () => { glisse = true; barre.style.setProperty('--r', barre.value / 10 + '%'); if (v.duration) tGauche.textContent = horloge(barre.value / 1000 * v.duration); });
  barre.addEventListener('change', () => { glisse = false; if (v.duration) v.currentTime = barre.value / 1000 * v.duration; });
  boite.addEventListener('pointermove', montrer);
  v.addEventListener('click', () => { if (boite.classList.contains('calme')) montrer(); else if (matchMedia('(hover:hover)').matches) lecture.click(); else boite.classList.add('calme'); });
  document.addEventListener('keydown', touches, true);
  window.addEventListener('pagehide', sauver);

  document.body.append(boite);
  boite.focus();
  v.src = url;
  v.play().catch((e) => { if (e.name === 'NotAllowedError') montrer(); });
  montrer();
  return { fermer };
}

const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export function boutonsVLC(url, titre) {
  const r = [];
  if (IOS) r.push(h('a', { class: 'premier', href: 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(url) }, icone('lecture'), 'Ouvrir dans VLC'));
  else {
    r.push(h('button', { class: 'premier', onclick: () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([`#EXTM3U\n#EXTINF:-1,${titre}\n${url}\n`], { type: 'audio/x-mpegurl' })), download: titre.replace(/[^\p{L}\p{N} ._-]/gu, '') + '.m3u' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } }, icone('lecture'), 'Ouvrir dans VLC'));
  }
  return r;
}
/* Ce que le navigateur a une chance de lire : sinon on propose VLC d'entrée. */
export function lisibleIci(version) {
  if (location.protocol === 'https:' && version.url.startsWith('http:')) return false;
  if (['mp4', 'm4v', 'mov', ''].includes(version.ext)) return true;
  if (version.ext === 'webm') return true;
  return version.ext === 'mkv' && !IOS && /Chrome\//.test(navigator.userAgent);
}
