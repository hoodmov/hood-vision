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
BANNIERE = (CSS + '<div style="position:relative;width:320px;height:180px;overflow:hidden;background:linear-gradient(150deg,#51657d,#1a2330 55%,#0a0c11)">'
            '<svg viewBox="0 0 512 512" width="250" height="250" style="position:absolute;left:-58px;top:-35px;overflow:visible">' + marque(False) + '</svg>'
            '<div style="position:absolute;left:190px;top:54px;color:#ffffffd0;text-shadow:0 0 9px #ffffff80;font-size:38px;line-height:.94;font-weight:400;letter-spacing:-.045em">hood<br>vision</div><div class="g"></div></div>')


# Titre : lettres fondues entre elles comme du verre liquide, nettes à gauche et floues à droite.
TITRE = '''<!DOCTYPE html><style>@font-face{font-family:A;src:url(file://%sweb/polices/intertight.woff2);font-weight:100 900}*{margin:0}svg{display:block}</style>
<svg width="620" height="150" viewBox="0 0 620 150"><defs>
<filter id="liquide" x="-5%%" y="-20%%" width="110%%" height="140%%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="3.9" result="f"/><feComponentTransfer in="f" result="forme"><feFuncA type="linear" slope="9" intercept="-3.1"/></feComponentTransfer>
<feGaussianBlur in="forme" stdDeviation="3.4" result="relief"/>
<feSpecularLighting in="relief" surfaceScale="7" specularConstant="1.15" specularExponent="24" lighting-color="#fff" result="eclat"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>
<feComposite in="eclat" in2="forme" operator="in" result="eclat"/>
<feFlood flood-color="#dfe7f2" flood-opacity=".34"/><feComposite in2="forme" operator="in" result="corps"/>
<feMorphology in="forme" operator="erode" radius="1.3" result="creux"/><feComposite in="forme" in2="creux" operator="out" result="bord"/>
<feFlood flood-color="#fff" flood-opacity=".5"/><feComposite in2="bord" operator="in" result="filet"/>
<feGaussianBlur in="forme" stdDeviation="9" result="h"/><feFlood flood-color="#fff" flood-opacity=".26"/><feComposite in2="h" operator="in" result="halo"/>
<feMerge><feMergeNode in="halo"/><feMergeNode in="corps"/><feMergeNode in="filet"/><feMergeNode in="eclat"/></feMerge></filter>
<filter id="flou" x="-10%%" y="-30%%" width="120%%" height="160%%"><feGaussianBlur stdDeviation="5.5"/></filter>
<linearGradient id="a"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="z"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="net" maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="150"><rect width="620" height="150" fill="url(#a)"/></mask><mask id="mou" maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="150"><rect width="620" height="150" fill="url(#z)"/></mask>
<g id="t"><text x="22" y="104" font-family="A" font-size="112" font-weight="560" letter-spacing="-6" filter="url(#liquide)">hood vision</text></g></defs>
<g mask="url(#net)"><use href="#t"/></g><g mask="url(#mou)"><g filter="url(#flou)"><use href="#t"/></g></g></svg>''' % P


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
        await tirer(BANNIERE, 320, 180, 2, 'tele/app/src/main/res/drawable-xhdpi/banniere.png')
        # Lumière de fond déjà calculée pour la télé, trop lente à la dessiner elle-même
        await tirer(CSS + '<div style="width:960px;height:540px;background:radial-gradient(60% 60% at 82% -8%,#4a6078b8,transparent 70%),radial-gradient(42% 46% at -6% 62%,#c9481f8c,transparent 72%),radial-gradient(70% 44% at 60% 112%,#5a1420a8,transparent 72%),#0d1016"></div><div class="g"></div>', 960, 540, 1, 'web/fond-tele.jpg')
        page = await nav.new_page(viewport={'width': 560, 'height': 132}, device_scale_factor=1)
        with open('/tmp/icone.html', 'w') as f:
            f.write(TITRE)
        await page.goto('file:///tmp/icone.html')
        await page.wait_for_timeout(250)
        await page.screenshot(path=P + 'web/titre.png', omit_background=True)
        await nav.close()


asyncio.run(main())
