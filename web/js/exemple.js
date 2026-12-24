// Films d'exemple, pour voir Hood Vision avec les vraies affiches avant d'ajouter sa playlist. Aucune vidéo derrière.
const FILMS = `Parasite|2019
Mad Max: Fury Road|2015
Blade Runner 2049|2017
Dune|2021
Dune : Deuxième partie|2024
Premier contact|2016
Interstellar|2014
Inception|2010
Oppenheimer|2023
The Grand Budapest Hotel|2014
Le Fabuleux Destin d’Amélie Poulain|2001
La Haine|1995
Portrait de la jeune fille en feu|2019
Anatomie d’une chute|2023
Titane|2021
Grave|2016
The Substance|2024
Drive|2011
Whiplash|2014
La La Land|2016
Pauvres Créatures|2023
The Lighthouse|2019
Get Out|2017
Le Voyage de Chihiro|2001
Spider-Man: New Generation|2018
Moonlight|2016
In the Mood for Love|2000
Pulp Fiction|1994
Alien, le huitième passager|1979
2001 : L’Odyssée de l’espace|1968
Shining|1980
Heat|1995
1917|2019
Everything Everywhere All at Once|2022
Aftersun|2022
Flow, le chat qui n’avait plus peur de l’eau|2024
Anora|2024
Sinners|2025
Une bataille après l’autre|2025
Sirāt|2025`;
const SERIES = `Breaking Bad|2008|7,13,13,13,16
Severance|2022|9,10
Chernobyl|2019|5
Arcane|2021|9,9
Le Bureau des légendes|2015|10,10,10,10,10
The Bear|2022|8,10,10
Dark|2017|10,8,8
Fleabag|2016|6,6`;

export function playlistExemple() {
  const l = ['#EXTM3U'];
  for (const [titre, annee] of FILMS.split('\n').map((x) => x.split('|'))) l.push(`#EXTINF:-1,${titre} (${annee})`, `https://exemple.invalid/${encodeURIComponent(titre)}.mp4`);
  for (const [titre, annee, nombres] of SERIES.split('\n').map((x) => x.split('|'))) {
    nombres.split(',').forEach((n, s) => { for (let e = 1; e <= +n; e++) l.push(`#EXTINF:-1,${titre} (${annee}) S${s + 1}E${e}`, `https://exemple.invalid/${encodeURIComponent(titre)}/${s + 1}/${e}.mp4`); });
  }
  return l.join('\n');
}
