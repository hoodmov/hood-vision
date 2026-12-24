#!/bin/bash
# Essai sur une télé simulée : mise en route par le téléphone, lecture d'un MKV à plusieurs pistes, reprise après coupure.
cd "$(dirname "$0")/.."
mkdir -p captures essai
ffmpeg -v error -y -f lavfi -i "testsrc=s=1280x720:r=24:d=180" -f lavfi -i "sine=440:d=180" -f lavfi -i "sine=880:d=180" \
  -f lavfi -i "color=black:s=16x16:d=1" -map 0:v -map 1:a -map 2:a -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a:0 ac3 -ac:a:0 6 -c:a:1 aac \
  -metadata:s:a:0 language=fre -metadata:s:a:1 language=eng essai/film.mkv
printf '1\n00:00:02,000 --> 00:02:50,000\nSous-titre de test\n' > essai/st.srt
ffmpeg -v error -y -i essai/film.mkv -i essai/st.srt -map 0 -map 1 -c copy -c:s srt -metadata:s:s:0 language=fre essai/film-st.mkv
{ echo '#EXTM3U'; for t in "Film un (2021)" "Film deux (2022)" "Film trois (2023)"; do echo "#EXTINF:-1,$t"; echo "http://10.0.2.2:9000/film-st.mkv?t=${t:5:2}"; done
  for e in 1 2; do echo "#EXTINF:-1,Une série S01E0$e"; echo "http://10.0.2.2:9000/film-st.mkv?e=$e"; done; } > essai/liste.m3u
python3 - <<'PY' >/dev/null 2>&1 &
import http.server, os, re
class S(http.server.SimpleHTTPRequestHandler):  # avec les demandes partielles, comme un vrai hébergement
    protocol_version = 'HTTP/1.1'
    def do_GET(s):
        f = 'essai/' + s.path.split('?')[0].strip('/')
        if not os.path.isfile(f): return s.send_error(404)
        n = os.path.getsize(f); m = re.match(r'bytes=(\d+)-(\d*)', s.headers.get('Range', '')); a, b = (int(m[1]), int(m[2] or n - 1)) if m else (0, n - 1)
        s.send_response(206 if m else 200); s.send_header('Accept-Ranges', 'bytes'); s.send_header('Content-Length', str(b - a + 1))
        if m: s.send_header('Content-Range', f'bytes {a}-{b}/{n}')
        s.end_headers()
        with open(f, 'rb') as x:
            x.seek(a); r = b - a + 1
            try:
                while r > 0: d = x.read(min(65536, r)); s.wfile.write(d); r -= len(d)
            except OSError: s.close_connection = True
http.server.ThreadingHTTPServer(('0.0.0.0', 9000), S).serve_forever()
PY
SERVEUR=$! # arrêté à la fin, sinon l'essai ne se termine jamais
trap 'kill $SERVEUR' EXIT
cap() { sleep "$2"; adb exec-out screencap -p > "captures/$1.png"; echo "capture $1"; }
touche() { for k in "$@"; do adb shell input keyevent "$k"; sleep 0.8; done; }
adb install -r tele/app/build/outputs/apk/release/app-release.apk
adb shell input keyevent HOME; sleep 45 # l'accueil de la télé finit de s'installer
adb logcat -c
adb shell am start -W -n fr.hood.vision/.Accueil
cap 1-accueil 20
for i in 1 2 3 4 5; do
  adb shell timeout 20 uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml captures/u.xml >/dev/null 2>&1
  A=$(grep -oE '10\.0\.2\.[0-9]+:[0-9]+/[a-z0-9]{6}' captures/u.xml | head -1); [ -n "$A" ] && break; adb shell am start -W -n fr.hood.vision/.Accueil; sleep 12
done
echo "adresse affichée : $A"
PORT=$(echo "$A" | sed -E 's/.*:([0-9]+)\/.*/\1/'); CODE=${A##*/}
adb forward tcp:18080 "tcp:${PORT:-8080}"
echo "formulaire : $(curl -s -m 10 "http://127.0.0.1:18080/$CODE" | grep -o '<title>.*</title>')"
echo "mauvais code : $(curl -s -m 10 -o /dev/null -w '%{http_code}' http://127.0.0.1:18080/zzzzzz)"
echo "envoi : $(curl -s -m 10 -X POST --data '{"playlist":"http://10.0.2.2:9000/liste.m3u","appareil":"Salon"}' "http://127.0.0.1:18080/$CODE")"
cap 2-films 10
touche DPAD_CENTER; cap 3-fiche 3
touche DPAD_CENTER; cap 4-lecture 14
touche DPAD_CENTER; cap 5-commandes 1
sleep 25
adb shell am force-stop fr.hood.vision # comme une télé coupée brusquement
adb shell am start -W -n fr.hood.vision/.Accueil
cap 6-reprendre 12
touche DPAD_CENTER; cap 7-reprise 10
touche BACK BACK; cap 8-retour 3
adb logcat -d | grep -E "AndroidRuntime|fr.hood|chromium|ExoPlayer|MediaCodec.*rror|ffmpeg" | tail -200 > captures/journal.txt
adb shell dumpsys package com.google.android.webview | grep -m1 versionName; adb shell run-as fr.hood.vision true 2>/dev/null
grep -E "FATAL|CONSOLE|ExoPlaybackException" captures/journal.txt | head -20
exit 0
