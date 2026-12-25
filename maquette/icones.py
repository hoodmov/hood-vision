"""Dessine l'icône, le favicon, la bannière télé et le grain. Demande Playwright, Pillow et Chrome."""
import asyncio
import os
import random

import numpy as np
from PIL import Image, ImageFilter
from playwright.async_api import async_playwright

P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
random.seed(4)
g = Image.new('LA', (160, 160))
g.putdata([(random.choice((0, 255)), random.randint(0, 17)) for _ in range(25600)])
g.save(P + 'web/grain.png')

def degrade(i, stops, x1=0, y1=0, x2=0, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


DEFS = '<defs>' + degrade('f', [(0, '#4a5c72', 1), (.55, '#1c2532', 1), (1, '#0b0d12', 1)], .1, 0, .6, 1) \
    + degrade('s', [(0, '#ffb04a', 1), (.42, '#f4511e', 1), (.7, '#a01a24', 1), (1, '#2a0812', 1)]) \
    + degrade('t', [(0, '#fff', .55), (.16, '#fff', .06), (.8, '#fff', 0), (1, '#000', .35)], 0, 0, 1, 0) \
    + '<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>' \
    + '<clipPath id="g"><rect width="256" height="512"/></clipPath>' \
    + ''.join(f'<clipPath id="k{i}"><rect x="{256 + 62 * i}" width="62" height="512"/></clipPath>' for i in range(5)) + '</defs>'


def marque(fond=True):
    """Une sphère de lumière : nette à gauche, vue à droite à travers des lames de verre qui la décalent."""
    boule = '<circle cx="{}" cy="256" r="150" fill="url(#s)"/>'
    lames = ''.join(f'<g clip-path="url(#k{i})"><g filter="url(#b)">{boule.format(256 + 10 + 15 * i)}</g>'
                    f'<rect x="{256 + 62 * i}" width="62" height="512" fill="url(#t)" opacity="{.8 - i * .2 if i < 3 else 0}"/></g>' for i in range(5))
    return (DEFS + ('<rect width="512" height="512" fill="url(#f)"/>' if fond else '')
            + f'<g clip-path="url(#g)">{boule.format(256)}</g>' + lames)


CSS = (f'<!DOCTYPE html><style>@font-face{{font-family:A;src:url(file://{P}web/polices/intertight.woff2);font-weight:100 900}}'
       '*{margin:0}body{font-family:A;overflow:hidden;position:relative}svg{display:block}'
       f'.g{{position:absolute;inset:0;background:url(file://{P}web/grain.png);opacity:.6}}</style>')
TITRE_NET = '<div style="padding:14px 16px;font-size:20px;line-height:1.3;font-weight:400;letter-spacing:-.035em;color:#fff;white-space:nowrap">hood vision</div>'
TITRE = (136, 54)  # taille affichée, marges comprises pour laisser le flou s'étaler
ECHELLE = 6


def flou_progressif(source, sortie, depart=16, fin=108, force=3.4):
    """Flou en dégradé continu : léger dès le h (x = 16), maximal au bout du mot (x = 108)."""
    a = Image.open(source).convert('RGBA').getchannel('A')
    n = 40
    piles = np.stack([np.asarray(a.filter(ImageFilter.GaussianBlur(force * ECHELLE * k / (n - 1))), dtype=np.float32) for k in range(n)])
    x = (np.arange(a.width) + .5) / ECHELLE
    t = np.clip((x - depart) / (fin - depart), 0, 1)
    rang = (.15 + .85 * t ** .8) * (n - 1)  # le h est déjà légèrement flou
    bas = np.minimum(rang.astype(int), n - 2)
    part = rang - bas
    col = np.arange(a.width)
    alpha = piles[bas, :, col].T * (1 - part) + piles[bas + 1, :, col].T * part
    alpha *= .96 - .36 * t
    im = Image.new('RGBA', a.size, (255, 255, 255, 0))
    im.putalpha(Image.fromarray(np.clip(alpha, 0, 255).astype('uint8')))
    im.resize((TITRE[0] * 4, TITRE[1] * 4), Image.LANCZOS).save(sortie, optimize=True)


BANNIERE = (CSS + '<div style="position:relative;width:320px;height:180px;overflow:hidden;background:linear-gradient(150deg,#51657d,#1a2330 55%,#0a0c11)">'
            '<svg viewBox="0 0 512 512" width="250" height="250" style="position:absolute;left:-58px;top:-35px;overflow:visible">' + marque(False) + '</svg>'
            '<div style="position:absolute;left:158px;top:54px"><img src="file://' + P + 'web/titre.png" width="177"></div><div class="g"></div></div>')


async def main():
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])

        async def tirer(html, l, h, echelle, sortie):
            page = await nav.new_page(viewport={'width': l, 'height': h}, device_scale_factor=echelle)
            with open('/tmp/icone.html', 'w') as f:
                f.write(html)
            await page.goto('file:///tmp/icone.html')
            await page.wait_for_timeout(250)
            await page.screenshot(path=P + sortie, **({'type': 'jpeg', 'quality': 88} if sortie.endswith('.jpg') else {}))
            await page.close()

        for n, sortie in ((512, 'web/icone-512.png'), (180, 'web/icone-180.png'), (48, 'web/favicon.png'),
                          (144, 'tele/app/src/main/res/mipmap-xxhdpi/icone.png')):
            await tirer(CSS + f'<svg viewBox="32 16 480 480" width="{n}" height="{n}">{marque()}</svg>' + ('<div class="g"></div>' if n > 100 else ''), n, n, 1, sortie)
        page = await nav.new_page(viewport={'width': TITRE[0], 'height': TITRE[1]}, device_scale_factor=ECHELLE)
        with open('/tmp/icone.html', 'w') as f:
            f.write(CSS + TITRE_NET)
        await page.goto('file:///tmp/icone.html')
        await page.wait_for_timeout(250)
        await page.screenshot(path='/tmp/titre-net.png', omit_background=True)
        flou_progressif('/tmp/titre-net.png', P + 'web/titre.png')
        await tirer(BANNIERE, 320, 180, 2, 'tele/app/src/main/res/drawable-xhdpi/banniere.png')
        # Lumière de fond déjà calculée pour la télé, trop lente à la dessiner elle-même
        await tirer(CSS + '<div style="width:960px;height:540px;background:radial-gradient(60% 60% at 82% -8%,#4a6078b8,transparent 70%),radial-gradient(42% 46% at -6% 62%,#c9481f8c,transparent 72%),radial-gradient(70% 44% at 60% 112%,#5a1420a8,transparent 72%),#0d1016"></div><div class="g"></div>', 960, 540, 1, 'web/fond-tele.jpg')
        await nav.close()


asyncio.run(main())
