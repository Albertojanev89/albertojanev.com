#!/usr/bin/env python3
"""Macht die Bildschirmfotos für /astro/beschreibung/ in allen Sprachen: bilder/astro/beschreibung/<sprache>-<name>.webp.
Vorher: python3 -m http.server 8150 -d <Repository>. Braucht Playwright und Pillow. Aufruf: bilder.py [sprache ...]"""
import asyncio, io, os, sys
from PIL import Image
from playwright.async_api import async_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); Z = R + '/bilder/astro/beschreibung/'; B = 'http://127.0.0.1:8150'; os.makedirs(Z, exist_ok=True)
ORT = '#o=48.14~11.58~Europe%2FBerlin~M%C3%BCnchen'; AUS = '&zi=M42&k=Sony~a7%20III~a&l=Sony~FE%2085mm%20f%2F1.4%20GM&f=85&bl=2.8&nf=1&hi=18.5&fi=1&m=nebel'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for l in sys.argv[1:] or ['de', 'en', 'sk', 'it', 'es', 'hr', 'ru']:
            q = '' if l == 'de' else '?lang=' + l; c = await b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2, reduced_motion='reduce', accept_downloads=True)
            async def neu(u, w=2500): g = await c.new_page(); await g.goto(B + u); await g.wait_for_timeout(w); return g
            async def still(g): await g.evaluate("document.querySelector('.ko-x')?.click()"); await g.wait_for_timeout(300)
            async def foto(g, n, breit=620):
                i = Image.open(io.BytesIO(await g.screenshot())).convert('RGB'); i.resize((breit, round(i.height * breit / i.width)), Image.LANCZOS).save(Z + l + '-' + n + '.webp', quality=74, method=6)
            async def ganz(g, s, ab=70): await g.evaluate("([s,a])=>{var e=document.querySelector(s);window.scrollTo({top:e.getBoundingClientRect().top+scrollY-a,behavior:'auto'})}", [s, ab]); await g.wait_for_timeout(700)
            g = await neu('/astro/' + q, 4500); await foto(g, 'ort'); await g.close()
            g = await neu('/astro/' + q + ORT); await still(g); await ganz(g, '#heute', 200); await foto(g, 'wetter')
            await g.evaluate("document.getElementById('h-ort2').click()"); await g.wait_for_timeout(1500); await still(g); await g.evaluate("document.activeElement&&document.activeElement.blur();scrollTo(0,150)"); await g.wait_for_timeout(500); await foto(g, 'motiv')
            await g.evaluate("document.getElementById('hm-nebel').click()"); await g.wait_for_timeout(2500); await g.fill('#hb-s', 'M42'); await g.wait_for_timeout(500); await g.evaluate("document.querySelector('#hb-l li button').click()"); await g.wait_for_timeout(2500); await still(g); await g.evaluate("document.activeElement&&document.activeElement.blur()"); await foto(g, 'kamera'); await g.close()
            g = await neu('/astro/' + q + ORT + AUS, 3500); await still(g); await g.evaluate("window.HEUTE.schritt('dunkel')"); await g.wait_for_timeout(1800); await g.evaluate("document.querySelector('.hi185').click()"); await g.wait_for_timeout(1800); await g.evaluate("document.querySelector('.lr-f').open=true;var e=document.getElementById('hb-e');e.scrollTop=document.querySelector('.lr-k').offsetTop-e.offsetTop-10"); await g.wait_for_timeout(400); await foto(g, 'himmel'); await g.close()
            g = await neu('/astro/' + q + ORT + AUS, 3500); await still(g); await ganz(g, '#h-gross', 190); await foto(g, 'ergebnis')
            async with g.expect_download() as d: await g.evaluate("[...document.querySelectorAll('[data-plan]')].filter(b=>b.getAttribute('data-plan')!=='pdf')[0].click()")
            i = Image.open(await (await d.value).path()).convert('RGB'); i.resize((720, 1018), Image.LANCZOS).save(Z + l + '-plan.webp', quality=78, method=6); await g.close()
            g = await neu('/astro/' + q + ORT); await g.click('.ko-k'); await g.wait_for_timeout(2500); await g.evaluate("[...document.querySelectorAll('.ko-p button')].filter(x=>x.offsetParent&&x.closest('.ko-v,.ko-f,.ko-log,.ko-l,.ko-p')&&/\\?/.test(x.textContent))[0].click()"); await g.wait_for_timeout(4500); await foto(g, 'luxi'); await g.close()
            for n, u in (('live', '/astro/live/'), ('welt', '/astro/milchstrasse/'), ('atlas', '/astro/atlas/')):
                g = await neu(u + q + ORT, 4500); await still(g)
                if n == 'atlas': await ganz(g, '#atlas', 110)
                await foto(g, n); await g.close()
            await c.close(); print(l, sum(os.path.getsize(Z + f) for f in os.listdir(Z) if f.startswith(l + '-')) // 1000, 'kB', flush=True)
        await b.close()
asyncio.run(main())
