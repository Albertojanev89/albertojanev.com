#!/usr/bin/env python3
"""Erzeugt js/orte.js (Ortsliste für /astro/milchstrassen-planer/).

Aufruf:  python3 tools/orte_bauen.py      (braucht: pip install geonamescache timezonefinder)
Quelle: GeoNames (geonames.org), Lizenz CC BY 4.0. Der Hinweis steht auf der Planer-Seite.
"""
import json, os
import geonamescache
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(os.path.dirname(geonamescache.__file__), 'data')
AT = dict(zip(['01', '02', '03', '04', '05', '06', '07', '08', '09'], ['Burgenland', 'Kärnten', 'Niederösterreich', 'Oberösterreich', 'Salzburg', 'Steiermark', 'Tirol', 'Vorarlberg', 'Wien']))
DE = {'01': 'Baden-Württemberg', '02': 'Bayern', '03': 'Bremen', '04': 'Hamburg', '05': 'Hessen', '06': 'Niedersachsen', '07': 'Nordrhein-Westfalen', '08': 'Rheinland-Pfalz', '09': 'Saarland', '10': 'Schleswig-Holstein', '11': 'Brandenburg', '12': 'Mecklenburg-Vorpommern', '13': 'Sachsen', '14': 'Sachsen-Anhalt', '15': 'Thüringen', '16': 'Berlin'}
# englischer GeoNames-Name -> deutscher Name (nur mit passendem Land)
DT = {'AT': 'Vienna=Wien', 'DE': 'Munich=München|Cologne=Köln|Nuremberg=Nürnberg|Hanover=Hannover|Frankfurt am Main=Frankfurt am Main',
      'CH': 'Geneve=Genf|Geneva=Genf|Zurich=Zürich', 'IT': 'Rome=Rom|Milan=Mailand|Naples=Neapel|Turin=Turin|Venice=Venedig|Florence=Florenz|Genoa=Genua|Trieste=Triest|Bolzano=Bozen|Merano=Meran|Trento=Trient|Syracuse=Syrakus',
      'CZ': 'Prague=Prag|Brno=Brünn|Pilsen=Pilsen|České Budějovice=Budweis', 'SK': 'Bratislava=Bratislava|Košice=Košice', 'HU': 'Győr=Győr', 'PL': 'Warsaw=Warschau|Kraków=Krakau|Gdańsk=Danzig|Wrocław=Breslau',
      'FR': 'Strasbourg=Straßburg|Nice=Nizza', 'BE': 'Brussels=Brüssel|Antwerpen=Antwerpen', 'NL': 'The Hague=Den Haag', 'DK': 'Copenhagen=Kopenhagen', 'GR': 'Athens=Athen|Thessaloníki=Thessaloniki', 'PT': 'Lisbon=Lissabon', 'ES': 'Sevilla=Sevilla',
      'RO': 'Bucharest=Bukarest', 'RS': 'Belgrade=Belgrad', 'UA': 'Kyiv=Kiew', 'RU': 'Moscow=Moskau|Saint Petersburg=Sankt Petersburg', 'EG': 'Cairo=Kairo', 'CN': 'Beijing=Peking', 'JP': 'Tokyo=Tokio', 'SG': 'Singapore=Singapur',
      'MX': 'Mexico City=Mexiko-Stadt', 'CU': 'Havana=Havanna', 'ZA': 'Cape Town=Kapstadt', 'US': 'New York City=New York', 'IL': 'Jerusalem=Jerusalem', 'HR': 'Rijeka=Rijeka', 'LU': 'Luxembourg=Luxemburg', 'MA': 'Marrakesh=Marrakesch', 'CY': 'Nicosia=Nikosia'}
DT = {c: dict(x.split('=') for x in s.split('|')) for c, s in DT.items()}
LAND = {'AT': 'Österreich', 'DE': 'Deutschland', 'CH': 'Schweiz', 'LI': 'Liechtenstein', 'IT': 'Italien', 'SI': 'Slowenien', 'SK': 'Slowakei', 'CZ': 'Tschechien', 'HU': 'Ungarn', 'HR': 'Kroatien', 'FR': 'Frankreich', 'ES': 'Spanien', 'PT': 'Portugal', 'GR': 'Griechenland', 'GB': 'Großbritannien', 'IE': 'Irland', 'NL': 'Niederlande', 'BE': 'Belgien', 'LU': 'Luxemburg', 'DK': 'Dänemark', 'SE': 'Schweden', 'NO': 'Norwegen', 'FI': 'Finnland', 'IS': 'Island', 'PL': 'Polen', 'RO': 'Rumänien', 'BG': 'Bulgarien', 'RS': 'Serbien', 'BA': 'Bosnien und Herzegowina', 'ME': 'Montenegro', 'MK': 'Nordmazedonien', 'AL': 'Albanien', 'TR': 'Türkei', 'UA': 'Ukraine', 'RU': 'Russland', 'US': 'USA', 'CA': 'Kanada', 'MX': 'Mexiko', 'BR': 'Brasilien', 'AR': 'Argentinien', 'CL': 'Chile', 'PE': 'Peru', 'BO': 'Bolivien', 'CO': 'Kolumbien', 'ZA': 'Südafrika', 'NA': 'Namibia', 'BW': 'Botswana', 'KE': 'Kenia', 'TZ': 'Tansania', 'EG': 'Ägypten', 'MA': 'Marokko', 'TN': 'Tunesien', 'DZ': 'Algerien', 'IN': 'Indien', 'CN': 'China', 'JP': 'Japan', 'KR': 'Südkorea', 'TH': 'Thailand', 'VN': 'Vietnam', 'ID': 'Indonesien', 'MY': 'Malaysia', 'SG': 'Singapur', 'PH': 'Philippinen', 'AU': 'Australien', 'NZ': 'Neuseeland', 'AE': 'Vereinigte Arabische Emirate', 'IL': 'Israel', 'JO': 'Jordanien', 'SA': 'Saudi-Arabien', 'CY': 'Zypern', 'MT': 'Malta', 'EE': 'Estland', 'LV': 'Lettland', 'LT': 'Litauen'}
# Orte, die Fotografen suchen, die aber in keiner Städteliste stehen (Koordinaten auf rund 1 km)
EXTRA = [('Attersee (See)', 'AT', '04', 47.90, 13.55), ('Großglockner, Kaiser-Franz-Josefs-Höhe', 'AT', '02', 47.07, 12.75), ('Hallstätter See', 'AT', '04', 47.58, 13.66), ('Neusiedler See', 'AT', '01', 47.83, 16.77),
         ('Dachstein, Krippenstein', 'AT', '04', 47.52, 13.69), ('Hochkar', 'AT', '03', 47.72, 14.92), ('Drei Zinnen', 'IT', '', 46.62, 12.30), ('Teide, Teneriffa', 'ES', '', 28.27, -16.64), ('Roque de los Muchachos, La Palma', 'ES', '', 28.76, -17.89)]
MIN = {'AT': 500, 'DE': 3000, 'CH': 3000, 'LI': 500, 'SI': 3000, 'SK': 4000, 'CZ': 5000, 'IT': 10000, 'HU': 10000, 'HR': 5000}
EU = 'FR ES PT GR GB IE NL BE LU DK SE NO FI IS PL RO BG RS BA ME MK AL CY MT EE LV LT'.split()
laender = json.load(open(DATA + '/countries.json'))
orte = json.load(open(DATA + '/cities500.json'))
orte = list(orte.values()) if isinstance(orte, dict) else orte
tz, zeilen, da = [], [], set()


def dazu(name, cc, a1, lat, lon, zone, alias=''):
    if zone not in tz:
        tz.append(zone)
    land = LAND.get(cc) or laender[cc]['name']
    teil = AT.get(a1) if cc == 'AT' else DE.get(a1) if cc == 'DE' else None
    k = (name, cc, teil)
    if k in da or '|' in name:
        return
    da.add(k)
    zeilen.append('|'.join([name, (teil + ', ' if teil and teil != name else '') + land, '%.2f' % lat, '%.2f' % lon, str(tz.index(zone)), alias]).rstrip('|'))


for o in sorted(orte, key=lambda o: -o['population']):
    cc, p = o['countrycode'], o['population']
    if p < MIN.get(cc, 20000 if cc in EU else 200000) and not (cc in ('NA', 'BW', 'IS', 'NZ', 'CL') and p > 15000):
        continue
    dt = DT.get(cc, {}).get(o['name'])
    dazu(dt or o['name'], cc, o.get('admin1code', ''), o['latitude'], o['longitude'], o['timezone'], o['name'] if dt and dt != o['name'] else '')
Z = {'AT': 'Europe/Vienna', 'IT': 'Europe/Rome', 'ES': 'Atlantic/Canary'}
for n, cc, a1, la, lo in EXTRA:
    dazu(n, cc, a1, la, lo, Z[cc])
INSELN = [('Apia', 'WS', -13.83, -171.77, 'Pacific/Apia'), ('Nukuʻalofa', 'TO', -21.14, -175.20, 'Pacific/Tongatapu'), ('Waitangi, Chathaminseln', 'NZ', -43.95, -176.55, 'Pacific/Chatham'), ('Kiritimati', 'KI', 1.87, -157.40, 'Pacific/Kiritimati'),
          ('Lord-Howe-Insel', 'AU', -31.55, 159.08, 'Australia/Lord_Howe'), ('Adak', 'US', 51.88, -176.65, 'America/Adak'), ('Suva', 'FJ', -18.14, 178.44, 'Pacific/Fiji')]
for n, cc, la, lo, z in INSELN:
    dazu(n, cc, '', la, lo, z)
# Zeitzonen-Stützpunkte (Raster 1°) überall dort, wo der nächste Ort der Liste eine falsche Zone hätte
from timezonefinder import TimezoneFinder
import numpy as np
from datetime import datetime
from zoneinfo import ZoneInfo
TF = TimezoneFinder()
P = [z.split('|') for z in zeilen]
la0 = np.array([float(p[2]) for p in P]); lo0 = np.array([float(p[3]) for p in P]); z0 = [tz[int(p[4])] for p in P]
def regel(z, _c={}):
    if z not in _c:
        _c[z] = tuple(datetime(2027, m, 15, 12, tzinfo=ZoneInfo(z)).utcoffset() for m in range(1, 13))
    return _c[z]
stuetz = []
for la in range(-89, 90):
    for lo in range(-180, 180):
        z = TF.timezone_at_land(lat=la, lng=lo)
        if not z:
            continue
        x = ((lo0 - lo + 180) % 360 - 180) * np.cos(np.radians(la))
        i = int(np.argmin(x * x + (la0 - la) ** 2))
        if regel(z0[i]) != regel(z):
            if z not in tz:
                tz.append(z)
            stuetz.append('%d,%d,%d' % (la, lo, tz.index(z)))
print(len(stuetz), 'Zeitzonen-Stützpunkte')
out = '/* Automatisch erzeugt mit tools/orte_bauen.py. Ortsdaten: GeoNames (geonames.org), CC BY 4.0 */\nwindow.ORTE_TZ=%s;\nwindow.ORTE=%s;\nwindow.ORTE_ZP="%s";\n' % (json.dumps(tz, separators=(',', ':')), json.dumps('\n'.join(zeilen), ensure_ascii=False), ';'.join(stuetz))
open(os.path.join(ROOT, 'js/orte.js'), 'w', encoding='utf-8', newline='\n').write(out)
print(len(zeilen), 'Orte,', len(out.encode()) // 1024, 'KB')
