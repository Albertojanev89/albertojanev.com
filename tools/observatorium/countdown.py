#!/usr/bin/env python3
"""Erzeugt js/countdown-daten.js aus daten/ereignisse.json: Beginn, Bild, Titelnummer, Sichtbarkeit und die Titel in 7 Sprachen.
Beginn: bei Mondfinsternissen der Eintritt in den Halbschatten (Kernschatten, wenn es einen gibt), bei Sonnenfinsternissen der erste
Kontakt in Österreich, sonst der berechnete Höhepunkt; Sternschnuppen: beste Zeit der Nacht."""
import json, os
from datetime import datetime, timezone
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(D))
E = json.load(open(D + '/daten/ereignisse.json', encoding='utf-8'))
m = lambda t: int(datetime.strptime(t, '%Y-%m-%dT%H:%MZ').replace(tzinfo=timezone.utc).timestamp() / 60)
SP = ('de', 'en', 'sk', 'it', 'es', 'hr', 'ru')
P = {'Merkur': 'Mercury Merkúr Mercurio Mercurio Merkur Меркурий', 'Venus': 'Venus Venuša Venere Venus Venera Венера', 'Mars': 'Mars Mars Marte Marte Mars Марс', 'Jupiter': 'Jupiter Jupiter Giove Júpiter Jupiter Юпитер',
     'Saturn': 'Saturn Saturn Saturno Saturno Saturn Сатурн', 'Uranus': 'Uranus Urán Urano Urano Uran Уран', 'Neptun': 'Neptune Neptún Nettuno Neptuno Neptun Нептун'}
P = {k: [k] + v.split() for k, v in P.items()}
W = {  # feste Titel
 'Frühlings-Tagundnachtgleiche': ['Spring equinox', 'Jarná rovnodennosť', 'Equinozio di primavera', 'Equinoccio de primavera', 'Proljetna ravnodnevica', 'Весеннее равноденствие'],
 'Herbst-Tagundnachtgleiche': ['Autumn equinox', 'Jesenná rovnodennosť', 'Equinozio d’autunno', 'Equinoccio de otoño', 'Jesenska ravnodnevica', 'Осеннее равноденствие'],
 'Sommersonnenwende': ['Summer solstice', 'Letný slnovrat', 'Solstizio d’estate', 'Solsticio de verano', 'Ljetni solsticij', 'Летнее солнцестояние'],
 'Wintersonnenwende': ['Winter solstice', 'Zimný slnovrat', 'Solstizio d’inverno', 'Solsticio de invierno', 'Zimski solsticij', 'Зимнее солнцестояние'],
 'Halbschatten-Mondfinsternis': ['Penumbral lunar eclipse', 'Polotieňové zatmenie Mesiaca', 'Eclissi lunare di penombra', 'Eclipse lunar penumbral', 'Polusjenična pomrčina Mjeseca', 'Полутеневое лунное затмение'],
 'Partielle Mondfinsternis': ['Partial lunar eclipse', 'Čiastočné zatmenie Mesiaca', 'Eclissi lunare parziale', 'Eclipse lunar parcial', 'Djelomična pomrčina Mjeseca', 'Частное лунное затмение'],
 'Totale Mondfinsternis': ['Total lunar eclipse', 'Úplné zatmenie Mesiaca', 'Eclissi lunare totale', 'Eclipse lunar total', 'Potpuna pomrčina Mjeseca', 'Полное лунное затмение'],
 'Partielle Sonnenfinsternis': ['Partial solar eclipse', 'Čiastočné zatmenie Slnka', 'Eclissi solare parziale', 'Eclipse solar parcial', 'Djelomična pomrčina Sunca', 'Частное солнечное затмение'],
 'Ringförmige Sonnenfinsternis': ['Annular solar eclipse', 'Prstencové zatmenie Slnka', 'Eclissi solare anulare', 'Eclipse solar anular', 'Prstenasta pomrčina Sunca', 'Кольцеобразное солнечное затмение'],
 'Hybride Sonnenfinsternis': ['Hybrid solar eclipse', 'Hybridné zatmenie Slnka', 'Eclissi solare ibrida', 'Eclipse solar híbrido', 'Hibridna pomrčina Sunca', 'Гибридное солнечное затмение'],
 'Totale Sonnenfinsternis': ['Total solar eclipse', 'Úplné zatmenie Slnka', 'Eclissi solare totale', 'Eclipse solar total', 'Potpuna pomrčina Sunca', 'Полное солнечное затмение'],
 'Minimond': ['Micromoon', 'Mikromesiac', 'Microluna', 'Microluna', 'Mikromjesec', 'Микролуние'], 'Supermond': ['Supermoon', 'Supermesiac', 'Superluna', 'Superluna', 'Supermjesec', 'Суперлуние'],
 'Mond bei den Plejaden': ['Moon near the Pleiades', 'Mesiac pri Plejádach', 'Luna vicino alle Pleiadi', 'Luna junto a las Pléyades', 'Mjesec kod Plejada', 'Луна у Плеяд'],
 'Mond in den Plejaden': ['Moon in the Pleiades', 'Mesiac v Plejádach', 'Luna nelle Pleiadi', 'Luna en las Pléyades', 'Mjesec u Plejadama', 'Луна в Плеядах'],
 'Mond bedeckt Jupiter': ['Moon covers Jupiter', 'Mesiac zakryje Jupiter', 'La Luna occulta Giove', 'La Luna oculta Júpiter', 'Mjesec zaklanja Jupiter', 'Луна закрывает Юпитер']}
S = {'Quadrantiden': 'Quadrantids|Kvadrantidy|Quadrantidi|Cuadrántidas|Kvadrantidi|Квадрантиды', 'Lyriden': 'Lyrids|Lyridy|Liridi|Líridas|Liridi|Лириды', 'Eta-Aquariiden': 'Eta Aquariids|Éta Akvaridy|Eta Aquaridi|Eta Acuáridas|Eta Akvaridi|Эта-Аквариды',
     'Delta-Aquariiden': 'Delta Aquariids|Delta Akvaridy|Delta Aquaridi|Delta Acuáridas|Delta Akvaridi|Дельта-Аквариды', 'Perseiden': 'Perseids|Perzeidy|Perseidi|Perseidas|Perzeidi|Персеиды', 'Orioniden': 'Orionids|Orionidy|Orionidi|Oriónidas|Orionidi|Ориониды',
     'Leoniden': 'Leonids|Leonidy|Leonidi|Leónidas|Leonidi|Леониды', 'Geminiden': 'Geminids|Geminidy|Geminidi|Gemínidas|Geminidi|Геминиды', 'Ursiden': 'Ursids|Ursidy|Ursidi|Úrsidas|Ursidi|Урсиды'}
def satz(vorlagen, *w): return [v.format(*[x[i] for x in w]) for i, v in enumerate(vorlagen)]
BEI = {'Saturn': 'Moon near Saturn|Mesiac pri Saturne|Luna vicino a Saturno|Luna junto a Saturno|Mjesec kod Saturna|Луна у Сатурна', 'Jupiter': 'Moon near Jupiter|Mesiac pri Jupiteri|Luna vicino a Giove|Luna junto a Júpiter|Mjesec kod Jupitera|Луна у Юпитера',
       'Mars': 'Moon near Mars|Mesiac pri Marse|Luna vicino a Marte|Luna junto a Marte|Mjesec kod Marsa|Луна у Марса', 'Venus': 'Moon near Venus|Mesiac pri Venuši|Luna vicino a Venere|Luna junto a Venus|Mjesec kod Venere|Луна у Венеры'}
def titel(e):
    d, t = e['daten'], e['titel']
    if e['art'] == 'opposition': return satz(['{0} am besten zu sehen', '{0} at its best', '{0} v opozícii', '{0} in opposizione', '{0} en oposición', '{0} u opoziciji', '{0} в противостоянии'], P[d['planet']])
    if e['art'] == 'elongation':
        return satz(['{0} am weitesten von der Sonne', '{0} farthest from the Sun', '{0} najďalej od Slnka', '{0} alla massima distanza dal Sole', '{0} en su mayor distancia al Sol', '{0} najdalje od Sunca', '{0} дальше всего от Солнца'], P[d['planet']])
    if e['art'] == 'meteore': n = t.replace(' Maximum', ''); return [n] + S[n].split('|')
    if t in W: return [t] + W[t]
    if t.startswith('Mond bei '): return [t] + BEI[t[9:]].split('|')
    a, b = t.split(' trifft '); return satz(['{0} trifft {1}', '{0} meets {1}', '{0} a {1}', '{0} incontra {1}', '{0} y {1} juntos', '{0} i {1} zajedno', '{0} и {1} рядом'], P[a], P[b])
B = {'Mond': 'mond', 'Merkur': 'merkur', 'Venus': 'venus', 'Mars': 'mars', 'Jupiter': 'jupiter', 'Saturn': 'saturn', 'Uranus': 'uranus', 'Neptun': 'neptun'}
def bild(e):
    a, d = e['art'], e['daten']
    if a == 'mofi': return 'blutmond' if e['titel'].startswith('Totale') else 'mond'
    if a == 'sofi': return 'finsternis'
    if a in ('opposition', 'elongation'): return B[d['planet']]
    if a == 'konjunktion': return B[e['titel'].split()[0]]
    return 'mond' if a in ('supermond', 'minimond') else 'erde'
T, Z = [], []
for e in E:
    d, k, t = e['daten'], 0, m(e['t'])   # k: 0 Höhepunkt, 1 Beginn, 2 beste Zeit, 3 Zeitpunkt
    if e['art'] == 'mofi': z = d['zeiten']; t = m(z['U1'] or z['P1']); k = 1
    elif e['art'] == 'sofi':
        b = [o['beginn'] for o in d['orte'].values() if o and o.get('beginn')]
        if b: t = m(min(b)); k = 1
    elif e['art'] == 'meteore' and d.get('beste_zeit_utc'): t = m(d['beste_zeit_utc']); k = 2
    elif e['art'] != 'meteore': k = 3
    n = titel(e); assert len(n) == 7, n
    if n not in T: T.append(n)
    Z.append([t, bild(e), T.index(n), {'sichtbar': 1, 'teilweise': 2, 'nicht sichtbar': 0, None: 3}[e['oesterreich']], k])
Z.sort()
open(ROOT + '/js/countdown-daten.js', 'w', encoding='utf-8').write('/* Erzeugt mit tools/observatorium/countdown.py aus den mit JPL-Bahndaten gerechneten Ereignissen: Beginn (Minuten seit 1970, UTC), Bild, Titel, Österreich (1 ja, 2 teilweise, 0 nein, 3 egal), Art der Uhrzeit */\nwindow.CD_E=%s;\nwindow.CD_T=%s;\n' % tuple(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in (Z, T)))
print(len(Z), 'Ereignisse,', len(T), 'Titel')
