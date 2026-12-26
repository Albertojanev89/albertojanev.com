#!/usr/bin/env python3
"""Holt die Aufrufzahlen der Videos aus js/app.js (Liste VIDEOS) von YouTube nach js/aufrufe.js.

Ohne Zugangsschlüssel: zuerst der öffentliche RSS-Feed des Kanals, fehlende Videos über ihre Videoseite.
Ist YouTube nicht erreichbar, bleibt der letzte Stand erhalten.
"""
import json, os, re, sys, urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZIEL = os.path.join(ROOT, 'js/aufrufe.js')
KANAL = 'https://www.youtube.com/@AlbertoJanevofficial'


def hole(url):
    q = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'de', 'Cookie': 'SOCS=CAI'})
    try:
        with urllib.request.urlopen(q, timeout=30) as r:
            return r.read().decode('utf-8', 'replace')
    except Exception as e:
        print('Nicht erreichbar: %s (%s)' % (url, e))
        return ''


app = open(os.path.join(ROOT, 'js/app.js'), encoding='utf-8').read()
block = app[app.index('var VIDEOS'):]
ids = re.findall(r'watch\?v=([\w-]{11})', block[:block.index('];')])
alt = json.loads(re.search(r'AUFRUFE=(\{.*?\})', open(ZIEL, encoding='utf-8').read(), re.S).group(1))

neu = {}
m = re.search(r'"(?:externalId|channelId)":"(UC[\w-]{22})"', hole(KANAL))
if m:
    feed = hole('https://www.youtube.com/feeds/videos.xml?channel_id=' + m.group(1))
    for e in feed.split('<entry>')[1:]:
        i, v = re.search(r'<yt:videoId>([\w-]{11})<', e), re.search(r'<media:statistics views="(\d+)"', e)
        if i and v:
            neu[i.group(1)] = int(v.group(1))
for i in ids:
    if i not in neu:
        v = re.search(r'"viewCount":"(\d+)"', hole('https://www.youtube.com/watch?v=' + i))
        if v:
            neu[i] = int(v.group(1))
print('Von YouTube gelesen: %d von %d Videos' % (len([i for i in ids if i in neu]), len(ids)))
werte = {i: neu.get(i, alt.get(i)) for i in sorted(ids) if neu.get(i, alt.get(i))}
if werte == alt:
    print('Keine Änderung')
    sys.exit(0)
with open(ZIEL, 'w', encoding='utf-8') as f:
    f.write('/* YouTube-Aufrufe je Video – automatisch erzeugt von tools/youtube_aufrufe.py, Stand %s */\nvar AUFRUFE=%s;\n'
            % (date.today().isoformat(), json.dumps(werte, separators=(',', ':'))))
