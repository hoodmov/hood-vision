/* Données de la maquette : vrais films, notes indicatives, résumés écrits pour l'occasion.
   Les affiches sont composées par Hood Vision ; dans l'app, celles de TMDB prennent leur place. */
(() => {
const F = `
Parasite|2019|132|8.5|Comédie,Thriller,Drame|Bong Joon-ho|Song Kang-ho,Lee Sun-kyun,Cho Yeo-jeong,Choi Woo-shik,Park So-dam|Une famille sans le sou se fait embaucher, un membre après l’autre, chez des gens très riches. La maison cache plus que ses habitants ne le croient.|#c9d86a,#1f3a2e
Mad Max: Fury Road|2015|120|7.6|Action,Science-fiction|George Miller|Tom Hardy,Charlize Theron,Nicholas Hoult,Hugh Keays-Byrne|Dans un désert sans loi, une conductrice de camion-citerne s’enfuit avec les captives d’un tyran. Un prisonnier se retrouve embarqué dans la course.|#f08a2c,#0f3a4a
Blade Runner 2049|2017|164|7.6|Science-fiction,Drame|Denis Villeneuve|Ryan Gosling,Harrison Ford,Ana de Armas,Sylvia Hoeks,Jared Leto|Un policier réplicant découvre un secret enterré depuis trente ans et part à la recherche d’un ancien collègue disparu.|#f29b38,#3a1430
Dune|2021|155|7.8|Science-fiction,Aventure|Denis Villeneuve|Timothée Chalamet,Rebecca Ferguson,Oscar Isaac,Zendaya,Jason Momoa|L’héritier d’une grande famille arrive sur la planète la plus convoitée de l’univers, où le désert dévore ceux qui ne l’écoutent pas.|#e3b778,#3b2a24
Dune : Deuxième partie|2024|166|8.1|Science-fiction,Aventure|Denis Villeneuve|Timothée Chalamet,Zendaya,Rebecca Ferguson,Austin Butler,Florence Pugh,Javier Bardem|Réfugié parmi les Fremen, Paul Atréides prépare sa revanche et redoute l’avenir que tout un peuple voit en lui.|#ef7b3a,#4a1c12
Premier contact|2016|116|7.6|Science-fiction,Drame|Denis Villeneuve|Amy Adams,Jeremy Renner,Forest Whitaker|Douze vaisseaux se posent sur Terre. Une linguiste doit comprendre leur langue avant que les armées ne perdent patience.|#b9c7c6,#22343a
Interstellar|2014|169|8.5|Aventure,Drame,Science-fiction|Christopher Nolan|Matthew McConaughey,Anne Hathaway,Jessica Chastain,Michael Caine|La Terre ne nourrit plus les siens. Un ancien pilote quitte ses enfants pour chercher un autre monde de l’autre côté d’un trou de ver.|#9cc4d8,#0e1d33
Inception|2010|148|8.4|Action,Science-fiction,Aventure|Christopher Nolan|Leonardo DiCaprio,Joseph Gordon-Levitt,Elliot Page,Tom Hardy,Ken Watanabe,Marion Cotillard|Un voleur de rêves reçoit une mission inverse : déposer une idée dans l’esprit d’un homme, sans qu’il s’en aperçoive.|#6f9fc0,#14202e
Oppenheimer|2023|181|8.1|Drame,Histoire|Christopher Nolan|Cillian Murphy,Emily Blunt,Robert Downey Jr.,Matt Damon,Florence Pugh|Le parcours du physicien qui a dirigé la mise au point de la bombe atomique, et ce que cette réussite lui a coûté.|#f26a2a,#22130f
The Grand Budapest Hotel|2014|100|8.0|Comédie,Drame|Wes Anderson|Ralph Fiennes,Tony Revolori,Saoirse Ronan,Willem Dafoe,Adrien Brody|Un concierge d’exception et son jeune groom se disputent un tableau de valeur avec une famille prête à tout.|#f2a5b8,#6a2350
Le Fabuleux Destin d’Amélie Poulain|2001|122|7.9|Comédie,Romance|Jean-Pierre Jeunet|Audrey Tautou,Mathieu Kassovitz,Rufus,Jamel Debbouze|Serveuse à Montmartre, Amélie décide d’arranger en secret la vie des autres, puis se demande quoi faire de la sienne.|#c8383a,#1f4a2c
La Haine|1995|98|8.1|Drame|Mathieu Kassovitz|Vincent Cassel,Hubert Koundé,Saïd Taghmaoui|Une journée et une nuit avec trois amis de banlieue, au lendemain d’une émeute, alors qu’un des leurs est entre la vie et la mort.|#d9d9d9,#1c1c1f
Portrait de la jeune fille en feu|2019|122|8.1|Drame,Romance,Histoire|Céline Sciamma|Noémie Merlant,Adèle Haenel,Luàna Bajrami,Valeria Golino|En 1770, une peintre doit faire le portrait d’une future mariée sans que celle-ci le sache. Elle l’observe le jour et la peint la nuit.|#e2673a,#1d4a4a
Anatomie d’une chute|2023|151|7.5|Thriller,Drame|Justine Triet|Sandra Hüller,Swann Arlaud,Milo Machado-Graner,Antoine Reinartz|Un homme est retrouvé mort au pied de son chalet. Au procès, c’est toute la vie du couple qui passe à la barre.|#dfe6ec,#31566e
Titane|2021|108|6.6|Drame,Horreur,Science-fiction|Julia Ducournau|Agathe Rousselle,Vincent Lindon,Garance Marillier|En fuite, une danseuse se fait passer pour le fils disparu d’un capitaine de pompiers, qui choisit d’y croire.|#ea4f8b,#241a4a
Grave|2016|99|6.9|Drame,Horreur|Julia Ducournau|Garance Marillier,Ella Rumpf,Rabah Naït Oufella|Élevée sans viande, une étudiante vétérinaire subit un bizutage qui éveille en elle un appétit inattendu.|#d2323c,#1a2a44
The Substance|2024|141|7.1|Horreur,Science-fiction|Coralie Fargeat|Demi Moore,Margaret Qualley,Dennis Quaid|Une vedette sur le déclin essaie un produit qui promet une meilleure version d’elle-même. Les deux doivent se partager le temps.|#ffd84a,#c21d4e
Drive|2011|100|7.6|Drame,Thriller,Crime|Nicolas Winding Refn|Ryan Gosling,Carey Mulligan,Bryan Cranston,Oscar Isaac|Cascadeur le jour, chauffeur pour braqueurs la nuit, un homme qui parle peu s’attache à sa voisine et au mauvais coup de son mari.|#f06ab0,#1c1c50
Whiplash|2014|107|8.4|Drame,Musique|Damien Chazelle|Miles Teller,J.K. Simmons,Melissa Benoist|Un jeune batteur intègre l’orchestre d’un professeur redouté, pour qui aucun prix n’est trop élevé.|#f0b429,#2a1710
La La Land|2016|129|7.9|Comédie,Drame,Romance,Musique|Damien Chazelle|Ryan Gosling,Emma Stone,John Legend,J.K. Simmons|À Los Angeles, une actrice et un pianiste s’aiment pendant que leurs carrières tirent chacune de leur côté.|#f2c53d,#2b2f7a
Pauvres Créatures|2023|141|7.7|Comédie,Romance,Science-fiction|Yorgos Lanthimos|Emma Stone,Mark Ruffalo,Willem Dafoe,Ramy Youssef|Ramenée à la vie par un savant, Bella découvre le monde sans aucune des habitudes qu’on attend d’elle.|#8fc3d6,#7a2f52
The Lighthouse|2019|109|7.4|Drame,Fantastique,Thriller|Robert Eggers|Robert Pattinson,Willem Dafoe|Deux gardiens de phare, une tempête qui ne finit pas, et de moins en moins de raison à partager.|#e4e4e0,#26282b
Get Out|2017|104|7.6|Horreur,Thriller|Jordan Peele|Daniel Kaluuya,Allison Williams,Catherine Keener,Bradley Whitford|Un photographe passe le week-end chez les parents de sa petite amie. Leur gentillesse a quelque chose qui ne va pas.|#7fb0c8,#14181f
Le Voyage de Chihiro|2001|125|8.5|Animation,Famille,Fantastique|Hayao Miyazaki|Rumi Hiiragi,Miyu Irino,Mari Natsuki|Ses parents changés en cochons, une petite fille travaille aux bains des esprits pour retrouver son nom et les siens.|#e8584a,#17405e
Spider-Man: New Generation|2018|117|8.4|Animation,Action,Aventure|Bob Persichetti,Peter Ramsey,Rodney Rothman|Shameik Moore,Jake Johnson,Hailee Steinfeld,Mahershala Ali|Un lycéen de Brooklyn apprend à devenir Spider-Man avec l’aide de plusieurs autres, venus d’univers voisins.|#f0325a,#1f1a6a
Moonlight|2016|111|7.4|Drame|Barry Jenkins|Trevante Rhodes,André Holland,Janelle Monáe,Mahershala Ali,Naomie Harris|Trois moments de la vie d’un garçon de Miami, de l’enfance à l’âge adulte, et ce qu’il n’arrive pas à dire.|#4aa8d8,#3a1a5e
In the Mood for Love|2000|98|8.1|Drame,Romance|Wong Kar-wai|Tony Leung Chiu-wai,Maggie Cheung|À Hong Kong, deux voisins comprennent que leurs conjoints les trompent ensemble. Ils se rapprochent sans oser l’avouer.|#d63a3a,#2a3a1c
Pulp Fiction|1994|154|8.5|Thriller,Crime|Quentin Tarantino|John Travolta,Samuel L. Jackson,Uma Thurman,Bruce Willis|Deux tueurs, un boxeur, une mallette et un couple de braqueurs se croisent dans un Los Angeles raconté dans le désordre.|#f2c230,#8a1c1c
Alien, le huitième passager|1979|117|8.2|Horreur,Science-fiction|Ridley Scott|Sigourney Weaver,Tom Skerritt,Ian Holm,John Hurt|Un équipage de fret répond à un signal inconnu et ramène à bord quelque chose qui grandit très vite.|#9ed35a,#0c1a14
2001 : L’Odyssée de l’espace|1968|149|8.1|Science-fiction,Aventure|Stanley Kubrick|Keir Dullea,Gary Lockwood,Douglas Rain|Un monolithe trouvé sur la Lune envoie un équipage vers Jupiter, avec un ordinateur qui ne se trompe jamais.|#f04a2e,#dfe3e8
Shining|1980|144|8.2|Horreur,Thriller|Stanley Kubrick|Jack Nicholson,Shelley Duvall,Danny Lloyd|Un écrivain garde un hôtel vide tout l’hiver avec sa femme et son fils. L’hôtel, lui, n’est pas si vide.|#e87a2a,#5e1420
Heat|1995|170|7.9|Action,Drame,Crime|Michael Mann|Al Pacino,Robert De Niro,Val Kilmer,Jon Voight|Un braqueur méthodique et le policier qui le traque se ressemblent plus qu’ils ne le voudraient.|#5f8fc4,#101c30
1917|2019|119|8.0|Guerre,Drame|Sam Mendes|George MacKay,Dean-Charles Chapman,Mark Strong|Deux soldats britanniques ont quelques heures pour traverser les lignes et empêcher une attaque vouée au massacre.|#d6b98a,#3a3524
Everything Everywhere All at Once|2022|139|7.8|Action,Aventure,Science-fiction|Daniel Kwan,Daniel Scheinert|Michelle Yeoh,Stephanie Hsu,Ke Huy Quan,Jamie Lee Curtis|En plein contrôle fiscal, la patronne d’une laverie apprend qu’elle seule peut sauver tous les univers.|#f29ad0,#2a5aa0
Aftersun|2022|101|7.7|Drame|Charlotte Wells|Paul Mescal,Frankie Corio|Vingt ans après, une femme repense aux vacances passées avec son père et cherche ce qu’elle n’avait pas vu.|#f2d28a,#2a7f9a
Flow, le chat qui n’avait plus peur de l’eau|2024|85|8.3|Animation,Aventure,Famille|Gints Zilbalodis||L’eau monte partout. Un chat solitaire trouve place sur un bateau et doit s’entendre avec les autres animaux.|#7fd0b8,#1f4f6e
Anora|2024|139|7.1|Comédie,Drame,Romance|Sean Baker|Mikey Madison,Mark Eydelshteyn,Yura Borisov|Une danseuse de Brooklyn épouse sur un coup de tête le fils d’un oligarque. La famille débarque pour annuler.|#ef4f6a,#3a1a6a
Sinners|2025|138|7.5|Horreur,Action,Thriller|Ryan Coogler|Michael B. Jordan,Hailee Steinfeld,Delroy Lindo,Jack O’Connell,Miles Caton|En 1932, des jumeaux rentrent dans le Mississippi ouvrir un club de blues. La première nuit attire des visiteurs affamés.|#f2612a,#2a0f1e
Une bataille après l’autre|2025|162|7.6|Thriller,Action,Crime|Paul Thomas Anderson|Leonardo DiCaprio,Teyana Taylor,Sean Penn,Benicio del Toro,Chase Infiniti|Un ancien révolutionnaire sort de sa cachette quand un vieil ennemi s’en prend à sa fille.|#e8b04a,#5a2a1a
Sirāt|2025|115|7.0|Drame,Aventure|Oliver Laxe|Sergi López,Bruno Núñez Arjona|Un père et son fils cherchent une jeune femme disparue de rave en rave, dans le désert marocain.|#d98a4a,#3a1e3a`;
const S = `
Breaking Bad|2008|8.9|Drame,Crime|Vince Gilligan|Bryan Cranston,Aaron Paul,Anna Gunn,Dean Norris|Un professeur de chimie malade se met à fabriquer de la drogue pour laisser de l’argent aux siens, et y prend goût.|7,13,13,13,16|#d8c93a,#1f4a2a
Severance|2022|8.4|Drame,Mystère,Science-fiction|Dan Erickson|Adam Scott,Britt Lower,Zach Cherry,John Turturro|Des employés acceptent une opération qui sépare leurs souvenirs du bureau de ceux de la maison.|9,10|#7fc4b8,#16394a
Chernobyl|2019|8.7|Drame,Histoire|Craig Mazin|Jared Harris,Stellan Skarsgård,Emily Watson|En avril 1986, un réacteur explose. Le récit de ceux qui ont contenu la catastrophe et de ceux qui l’ont niée.|5|#c9b86a,#2e332a
Arcane|2021|8.8|Animation,Action,Science-fiction|Christian Linke,Alex Yee|Hailee Steinfeld,Ella Purnell,Katie Leung|Deux sœurs se retrouvent dans des camps opposés d’une ville coupée entre le luxe et les bas-fonds.|9,9|#ee4f9a,#1a4a7a
Le Bureau des légendes|2015|7.9|Drame,Thriller|Éric Rochant|Mathieu Kassovitz,Jean-Pierre Darroussin,Florence Loiret Caille,Sara Giraudeau|De retour de six ans sous couverture, un agent de la DGSE n’arrive pas à quitter l’homme qu’il était là-bas.|10,10,10,10,10|#c4a36a,#1e2b38
The Bear|2022|8.2|Comédie,Drame|Christopher Storer|Jeremy Allen White,Ayo Edebiri,Ebon Moss-Bachrach|Un chef étoilé reprend la sandwicherie de son frère, à Chicago, avec une équipe qui ne l’attendait pas.|8,10,10|#4a8ad0,#6a1c1c
Dark|2017|8.4|Mystère,Drame,Science-fiction|Baran bo Odar,Jantje Friese|Louis Hofmann,Lisa Vicari,Andreas Pietschmann|La disparition d’un enfant révèle ce qui relie quatre familles d’une petite ville allemande, sur plusieurs époques.|10,8,8|#e0c832,#17201f
Fleabag|2016|8.3|Comédie,Drame|Phoebe Waller-Bridge|Phoebe Waller-Bridge,Sian Clifford,Olivia Colman,Andrew Scott|Une Londonienne en deuil commente sa vie face caméra, avec un humour qui tient tout le reste à distance.|6,6|#d64a4a,#20304a`;
const HORS = { film: 'Mulholland Drive|2001|7.8,Burning|2018|7.4,Le Samouraï|1967|7.7,Memories of Murder|2003|8.1,Perfect Days|2023|7.8,The Zone of Interest|2023|7.0'.split(','), serie: 'The Wire|2002|8.6,Twin Peaks|1990|8.3,Succession|2018|8.2'.split(',') };

const gens = new Map(), personne = (n) => { if (!gens.has(n)) gens.set(n, gens.size + 1); return { id: gens.get(n), n, ph: '', r: '' }; };
const liste = (t) => (t ? t.split(',').map((x) => personne(x.trim())) : []);
const films = F.trim().split('\n').map((l) => l.split('|')), series = S.trim().split('\n').map((l) => l.split('|'));
const teintes = new Map([...films.map((x) => [x[0], x[8].split(',')]), ...series.map((x) => [x[0], x[8].split(',')])]);
const cle = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const parCle = new Map([...teintes].map(([t, c]) => [cle(t), c]));
const jour = (a, i) => `${a}-${String(1 + i * 7 % 12).padStart(2, '0')}-${String(1 + i * 5 % 27).padStart(2, '0')}`;

window.HOODVISION_DEMO = {
  tele: document.documentElement.dataset.demo === 'tele',
  video: 'demo.mp4',
  couleurs: (f) => parCle.get(cle(f.titre)),
  preparer({ fiches, Bibliotheque, analyser, noterPosition, noter, regler, etat }) {
    let m3u = '#EXTM3U\n';
    for (const [t, a] of films) for (const q of ['Dune', 'Heat', 'Interstellar'].includes(t) ? ['1080p', '4K'] : ['1080p']) m3u += `#EXTINF:-1,${t} (${a}) ${q}\nhttps://exemple.fr/films/${encodeURIComponent(t)}.${q}.mkv\n`;
    for (const [t, , , , , , , n] of series) n.split(',').forEach((nb, s) => { for (let e = 1; e <= +nb; e++) m3u += `#EXTINF:-1,${t} S${String(s + 1).padStart(2, '0')}E${String(e).padStart(2, '0')}\nhttps://exemple.fr/series/${encodeURIComponent(t)}/${s + 1}/${e}.mkv\n`; });
    const bib = new Bibliotheque(analyser(m3u).entrees);
    const trouver = (t) => bib.toutes.find((f) => cle(f.titre) === cle(t));
    const manquants = [];
    films.forEach(([t, a, d, n, g, r, ac, syn], i) => { const f = trouver(t); if (!f) { manquants.push(t); return; } fiches.par.set(f.id, { quand: Date.now(), f: { tmdb: i + 1, titre: t, original: t, date: jour(a, i), synopsis: syn, affiche: '', fond: '', note: +n, votes: 9000, genres: g.split(','), duree: +d, real: liste(r), acteurs: liste(ac) } }); });
    series.forEach(([t, a, n, g, r, ac, syn], i) => { const f = trouver(t); if (!f) { manquants.push(t); return; } fiches.par.set(f.id, { quand: Date.now(), f: { tmdb: 500 + i, titre: t, original: t, date: jour(a, i), synopsis: syn, affiche: '', fond: '', note: +n, votes: 5000, genres: g.split(','), duree: 0, real: liste(r), acteurs: liste(ac) } }); });
    if (manquants.length) console.error('Maquette, titres perdus :', manquants);
    regler({ appareil: 'Salon' });
    if (!Object.keys(etat.progres).length) {
      const h = Date.now(), poser = (id, p, d, il, a) => { noterPosition(id, p, d, h - il * 36e5); etat.progres[id].a = a; };
      poser(trouver('Dune : Deuxième partie').id, 6120, 9960, 3, 'Chambre');
      poser(trouver('Severance').episodes[3].id, 1500, 2820, 26, 'Salon');
      poser(trouver('Heat').id, 2400, 10200, 50, 'Salon');
      poser(trouver('The Bear').episodes[1].id, 1790, 1800, 70, 'Chambre');
      for (const t of ['Drive', 'Aftersun', 'In the Mood for Love', 'Arcane', 'Sirāt']) noter('liste', trouver(t).id, { o: 1 });
    }
    const de = (t) => { const f = trouver(t), m = fiches.par.get(f.id).f; return { tmdb: m.tmdb, titre: t, date: m.date, affiche: '', note: m.note }; };
    const hors = (type, i) => { const [titre, a, n] = HORS[type][i].split('|'); return { tmdb: 9000 + i, titre, date: a + '-01-01', affiche: '', note: +n }; };
    const note = (l) => [...l].sort((a, b) => b.note - a.note);
    const tops = { quand: Date.now() - 2 * 36e5, listes: [
      { id: 'tendances', nom: 'Tendances de la semaine', type: 'film', titres: ['Une bataille après l’autre', 'Sinners', 'Dune : Deuxième partie', 'Sirāt'].map(de).concat(hors('film', 4), ['The Substance', 'Oppenheimer', 'Anora', 'Interstellar'].map(de), hors('film', 5)) },
      { id: 'notes', nom: 'Les films les mieux notés', type: 'film', titres: note([...films.map((x) => de(x[0])), ...[0, 1, 2, 3].map((i) => hors('film', i))]).slice(0, 25) },
      { id: 'seriestendances', nom: 'Séries tendances', type: 'serie', titres: [de('Severance'), de('The Bear'), hors('serie', 2), de('Arcane'), de('Breaking Bad')] },
      { id: 'seriesnotes', nom: 'Les séries les mieux notées', type: 'serie', titres: note([...series.map((x) => de(x[0])), ...[0, 1].map((i) => hors('serie', i))]) }] };
    return { bib, tops };
  },
};

// Télécommande de la maquette : la page qui nous contient envoie les touches.
addEventListener('message', (e) => {
  if (e.source !== parent || typeof e.data?.touche !== 'string') return;
  const k = e.data.touche;
  if (k === 'Accueil') { document.querySelector('.panneau')?.remove(); window.hoodvisionRetour?.(); location.hash = 'accueil'; return; }
  if (k === 'Retour') { window.hoodvisionRetour?.(); return; }
  const cible = document.activeElement || document.body;
  if (cible.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })) && k === 'Enter') cible.click?.();
});
})();
