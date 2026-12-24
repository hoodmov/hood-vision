#!/bin/bash
# Assemble la maquette à partir du vrai code de l'app.
set -e
cd "$(dirname "$0")"; rm -rf sortie; mkdir sortie
cp -r ../web/js ../web/polices ../web/style.css ../web/grain.png ../web/titre.png ../web/fond-tele.jpg sortie/
cp index.html demo.js demo.mp4 sortie/
for m in tele web; do
  sed -e "s/<html lang=\"fr\">/<html lang=\"fr\" data-demo=\"$m\">/" -e '/Content-Security-Policy/d;/manifest/d;/rel="icon"/d;/apple-touch-icon/d' \
      -e 's#<script src="js/qrcode.js" defer></script>#<script src="js/qrcode.js" defer></script>\n<script src="demo.js"></script>#' ../web/index.html > sortie/$m.html
done
