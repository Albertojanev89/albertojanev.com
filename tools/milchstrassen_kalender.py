#!/usr/bin/env python3
"""Berechnet die Tabelle für /milchstrassen-kalender-JAHR/ (Schärding, 48,46° N, 13,43° O).

Aufruf:  python3 tools/milchstrassen_kalender.py 2027      (braucht: pip install astropy)

Gezählt werden Minuten, in denen gleichzeitig gilt:
  galaktisches Zentrum mindestens 5° hoch, Sonne mindestens 18° unter dem Horizont, Mond unter dem Horizont.
Ausgabe: JSON, eine Zeile pro Neumond.
"""
import json, sys, warnings
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import numpy as np
import astropy.units as u
from astropy.coordinates import AltAz, EarthLocation, SkyCoord, get_body, get_sun
from astropy.time import Time
from astropy.utils import iers
iers.conf.auto_download = False
iers.conf.iers_degraded_accuracy = 'warn'
warnings.filterwarnings('ignore')
YEAR = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
LOC = EarthLocation(lat=48.457 * u.deg, lon=13.431 * u.deg, height=320 * u.m)
GC = SkyCoord('17h45m40s', '-29d00m28s')
TZ, UTC = ZoneInfo('Europe/Vienna'), ZoneInfo('UTC')
STEP = 5


def night(d):
    """d = Datum des Abends. Liefert (Minuten, Start, Ende, max. Höhe, Azimut Start, Azimut Ende)."""
    t0 = datetime(d.year, d.month, d.day, 15, tzinfo=UTC)
    ts = [t0 + timedelta(minutes=STEP * i) for i in range(16 * 60 // STEP)]
    T = Time([t.replace(tzinfo=None) for t in ts])
    A = AltAz(obstime=T, location=LOC)
    g = GC.transform_to(A)
    ok = (g.alt.deg >= 5) & (get_sun(T).transform_to(A).alt.deg <= -18) & (get_body('moon', T, LOC).transform_to(A).alt.deg <= 0)
    i = np.where(ok)[0]
    if not len(i):
        return None
    return (len(i) * STEP, ts[i[0]].astimezone(TZ), ts[i[-1]].astimezone(TZ), float(g.alt.deg[i].max()),
            float(g.az.deg[i[0]]), float(g.az.deg[i[-1]]))


def newmoons():
    h = Time(datetime(YEAR, 1, 1)) + np.arange(0, 366 * 24) * u.hour
    s, m = get_sun(h), get_body('moon', h, LOC)
    lon = (m.geocentrictrueecliptic.lon.deg - s.geocentrictrueecliptic.lon.deg) % 360
    return [h[k + 1].to_datetime(timezone=TZ) for k in np.where((lon[:-1] > 300) & (lon[1:] < 60))[0]]


rows = []
for nm in newmoons():
    c = [(nm + timedelta(days=k)).date() for k in range(-9, 10)]
    r = [(d, night(d)) for d in c]
    r = [(d, n) for d, n in r if n]
    if not r:
        rows.append({'neumond': nm.isoformat(), 'beste': None})
        continue
    top = max(n[0] for _, n in r)
    good = [d for d, n in r if n[0] >= 0.8 * top]
    mid = min((x for x in r if x[1][0] >= 0.8 * top), key=lambda x: abs((datetime(x[0].year, x[0].month, x[0].day, 23, tzinfo=TZ) - nm).total_seconds()))
    d, n = mid
    rows.append({'neumond': nm.strftime('%d.%m. %H:%M'), 'nacht': d.isoformat(), 'minuten': n[0], 'von': n[1].strftime('%H:%M'),
                 'bis': n[2].strftime('%H:%M'), 'hoehe': round(n[3], 1), 'az': [round(n[4]), round(n[5])],
                 'gut_von': good[0].isoformat(), 'gut_bis': good[-1].isoformat(), 'gut_n': len(good)})
print(json.dumps(rows, indent=0, ensure_ascii=False))
