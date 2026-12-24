"""Dessine l'icône, le favicon, la bannière télé et le grain. Demande Playwright, Pillow et Chrome."""
import asyncio
import os
import random

from PIL import Image
from playwright.async_api import async_playwright

P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
random.seed(4)
g = Image.new('LA', (160, 160))
g.putdata([(random.choice((0, 255)), random.randint(0, 17)) for _ in range(25600)])
g.save(P + 'web/grain.png')

# H : deux montants et une barre, coins adoucis. Net, devant une sphère floue : une mise au point.
H = ('M150 118h62a14 14 0 0 1 14 14v84h60v-84a14 14 0 0 1 14-14h62a14 14 0 0 1 14 14v248a14 14 0 0 1-14 14h-62'
     'a14 14 0 0 1-14-14v-88h-60v88a14 14 0 0 1-14 14h-62a14 14 0 0 1-14-14V132a14 14 0 0 1 14-14z')


def degrade(i, stops, x1=0, y1=0, x2=0, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


DEFS = '<defs>' + degrade('f', [(0, '#4a5c72', 1), (.55, '#1c2532', 1), (1, '#0b0d12', 1)], .1, 0, .6, 1) \
    + degrade('s', [(0, '#f29a35', 1), (.45, '#e4481c', 1), (.72, '#6d1420', 1), (1, '#12060c', 1)]) \
    + degrade('n', [(0, '#ffe2ae', 1), (.38, '#ff9a34', 1), (.72, '#f2431b', 1), (1, '#a81626', 1)]) \
    + degrade('v', [(0, '#e6ebf2', 1), (1, '#9aa5b6', 1)]) \
    + degrade('l', [(0, '#fff', .95), (.5, '#fff', .15), (1, '#fff', .6)], 0, 0, 1, 1) \
    + '<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>' \
    + f'<clipPath id="h"><path d="{H}"/></clipPath></defs>'


def marque(fond=True):
    return (DEFS + ('<rect width="512" height="512" fill="url(#f)"/>' if fond else '')
            + '<circle cx="256" cy="262" r="186" fill="url(#s)" filter="url(#b)"/>'
            + '<g clip-path="url(#h)"><rect width="512" height="512" fill="url(#v)"/><circle cx="256" cy="258" r="140" fill="url(#n)"/></g>'
            + f'<path d="{H}" fill="none" stroke="url(#l)" stroke-width="3"/>')


CSS = (f'<!DOCTYPE html><style>@font-face{{font-family:A;src:url(file://{P}web/polices/intertight.woff2);font-weight:100 900}}'
       '*{margin:0}body{font-family:A;overflow:hidden;position:relative}svg{display:block}'
       f'.g{{position:absolute;inset:0;background:url(file://{P}web/grain.png);opacity:.6}}</style>')
BANNIERE = (CSS + '<div style="position:relative;width:320px;height:180px;overflow:hidden;background:linear-gradient(150deg,#51657d,#1a2330 55%,#0a0c11)">'
            '<svg viewBox="0 0 512 512" width="250" height="250" style="position:absolute;left:-46px;top:-37px;overflow:visible">' + marque(False) + '</svg>'
            '<div style="position:absolute;left:176px;top:54px;color:#fff;font-size:38px;line-height:.94;font-weight:400;letter-spacing:-.045em">Hood<br>Vision</div><div class="g"></div></div>')


async def main():
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])

        async def tirer(html, l, h, echelle, sortie):
            page = await nav.new_page(viewport={'width': l, 'height': h}, device_scale_factor=echelle)
            with open('/tmp/icone.html', 'w') as f:
                f.write(html)
            await page.goto('file:///tmp/icone.html')
            await page.wait_for_timeout(250)
            await page.screenshot(path=P + sortie)
            await page.close()

        for n, sortie in ((512, 'web/icone-512.png'), (180, 'web/icone-180.png'), (48, 'web/favicon.png'),
                          (144, 'tele/app/src/main/res/mipmap-xxhdpi/icone.png')):
            await tirer(CSS + f'<svg viewBox="36 38 440 440" width="{n}" height="{n}">{marque()}</svg>' + ('<div class="g"></div>' if n > 100 else ''), n, n, 1, sortie)
        await tirer(BANNIERE, 320, 180, 2, 'tele/app/src/main/res/drawable-xhdpi/banniere.png')
        await nav.close()


asyncio.run(main())
