/* Affiche de secours, quand TMDB n'a pas d'image : le titre composé en pleine largeur, comme une affiche imprimée.
   La police Anybody se dilate de 50 à 150 % ; chaque ligne prend la largeur exacte de l'affiche. */
const AVANCES = {"A":[34,76,118],"B":[34,71,108],"C":[34,71,108],"D":[34,70,107],"E":[23,59,96],"F":[23,55,88],"G":[34,73,112],"H":[34,72,111],"I":[17,33,49],"J":[34,70,107],"K":[35,67,100],"L":[23,54,85],"M":[55,96,138],"N":[44,83,123],"O":[33,73,112],"P":[34,68,102],"Q":[34,73,112],"R":[34,70,105],"S":[34,71,108],"T":[28,67,105],"U":[34,73,112],"V":[35,72,110],"W":[56,107,158],"X":[37,73,108],"Y":[36,74,112],"Z":[23,61,99],"À":[34,76,118],"Â":[34,76,118],"Ä":[34,76,118],"Ç":[34,71,108],"É":[23,59,96],"È":[23,59,96],"Ê":[23,59,96],"Ë":[23,59,96],"Î":[17,33,49],"Ï":[17,33,49],"Ô":[33,73,112],"Ö":[33,73,112],"Ù":[34,73,112],"Û":[34,73,112],"Ü":[34,73,112],"Œ":[40,106,172],"0":[34,64,94],"1":[30,60,91],"2":[34,65,97],"3":[33,65,98],"4":[36,65,93],"5":[33,65,96],"6":[33,65,97],"7":[29,59,88],"8":[33,64,96],"9":[33,65,98]," ":[9,26,42],"'":[13,20,26],"’":[13,22,30],"-":[22,48,74],".":[18,26,35],",":[19,33,47],"!":[20,28,37],"?":[36,66,96],":":[18,27,36],"&":[44,85,126]}; // largeur des lettres (centièmes de cadratin) à 50, 100 et 150 %
const large = (t, i) => [...t].reduce((s, c) => s + (AVANCES[c] || AVANCES.N)[i], 0) / 100;
const PALETTES = [['#e8543f', '#2b1036'], ['#f2b632', '#5b1f3a'], ['#3aa6c9', '#101f4a'], ['#4fae72', '#0f2c3a'], ['#ef7fa2', '#40144a'], ['#8a78e6', '#1b1140'], ['#f08a4b', '#3a1020'], ['#c9d3dc', '#28323f']];

const PETITS = new Set('LE LA LES DE DU DES UN UNE ET À AU AUX EN D L THE OF A AND IN QUI N NE SUR DANS'.split(' '));
function lignes(titre) {
  const mots = titre.toLocaleUpperCase('fr').replace(/[«»“”"]/g, '').replace(/’/g, "'").split(/\s+/).filter((m) => /[\p{L}\p{N}&]/u.test(m)), r = [];
  let tampon = '';
  for (const m of mots) {
    const suite = tampon ? tampon + ' ' + m : m;
    if (PETITS.has(m) || m.length < 2) { tampon = suite; continue; }
    r.push(suite); tampon = '';
  }
  if (tampon) { if (r.length) r[r.length - 1] += ' ' + tampon; else r.push(tampon); }
  while (r.length > 5) { // trop de lignes : on réunit les deux voisines les plus courtes
    let i = 0;
    for (let k = 1; k < r.length - 1; k++) if ((r[k] + r[k + 1]).length < (r[i] + r[i + 1]).length) i = k;
    r.splice(i, 2, r[i] + ' ' + r[i + 1]);
  }
  return r;
}

export const palette = (graine) => PALETTES[[...graine].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length];

export function composer(titre, annee, couleurs = palette(titre)) {
  const a = document.createElement('div');
  a.className = 'typo';
  a.style.setProperty('--c1', couleurs[0]);
  a.style.setProperty('--c2', couleurs[1]);
  const l = lignes(titre), corps = Math.min(30, 96 / l.length); // hauteur visée, en centièmes de largeur
  for (const t of l) {
    const [e, m, g] = [0, 1, 2].map((i) => large(t, i));
    let taille = corps, w = 84 / taille;
    if (w < e) { taille = 84 / e; w = e; } else if (w > g) { taille = Math.min(34, 84 / g); w = g; }
    const s = document.createElement('span');
    s.textContent = t;
    s.style.fontSize = taille.toFixed(2) + 'cqw';
    s.style.fontStretch = Math.max(50, Math.min(150, w <= m ? 50 + 50 * (w - e) / (m - e) : 100 + 50 * (w - m) / (g - m))).toFixed(1) + '%';
    a.append(s);
  }
  if (annee) { const s = document.createElement('small'); s.textContent = annee; a.append(s); }
  return a;
}
