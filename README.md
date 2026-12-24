# Hood Vision

Lecteur personnel pour regarder ses propres films et séries à partir d'une playlist M3U, sur Google TV, iPhone et Mac.

Ce dépôt ne contient que le code. Aucun film, aucune playlist, aucune clé : tout se saisit dans l'app et reste sur l'appareil, ou dans un dépôt GitHub privé séparé (`hood-vision-donnees`) pour partager la reprise de lecture.

## Organisation

- `web/` : l'interface, commune au site et à l'app télé
- `tele/` : l'app Android TV (lecteur natif Media3)
- `maquette/` : une démonstration sans playlist, `maquette/construire.sh` l'assemble
- `.github/workflows/publier.yml` : à chaque modification, fabrique l'app et met le site en ligne

## Installer sur un Chromecast avec Google TV

L'app se télécharge à l'adresse du site suivie de `/tv.apk`.

La clé `tele/app/hoodvision.p12` est publique. Elle sert seulement à installer une mise à jour par-dessus l'ancienne version : n'installe que le fichier venant de ce dépôt.

## Crédits

This product uses the TMDB API but is not endorsed or certified by TMDB.

Code sous licence GPL-3.0, comme le décodeur son [media3-ffmpeg-decoder](https://github.com/jellyfin/jellyfin-androidx-media) de Jellyfin. Polices Anybody et Instrument Sans sous licence OFL. Générateur de QR code de Kazuhiko Arase sous licence MIT.
