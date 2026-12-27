#!/usr/bin/env python3
"""Erzeugt js/ausruestung.js: Kameras und Objektive für den Planer auf /astro/.

Aufruf:  git clone --depth 1 https://github.com/lensfun/lensfun.git /tmp/lensfun
         python3 tools/observatorium/ausruestung.py /tmp/lensfun/data/db
Kameras: Herstellerangaben (Sensor, Megapixel, höchste normale ISO), von Hand gepflegt. Stand Dezember 2026.
Objektive: eigene Liste (vor allem für Astrofotografie) plus Lensfun-Datenbank (CC BY-SA 3.0).
Neue Kamera oder neues Objektiv: hier eine Angabe ergänzen und das Skript neu starten.
"""
import glob, os, re, sys
import xml.etree.ElementTree as ET
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Marke | Bajonett | Sensor in mm | Ausleserauschen in Elektronen bei hoher ISO (typisch) | Modell:Megapixel:höchste normale ISO
KAM = '''
Sony|E|35.7x23.8|1.8|a7R VI:66.8:32000, a7 V:33:51200, a1 II:50.1:32000, a7R V:61:32000, a7 IV:33:51200, a7C II:33:51200, a7CR:61:32000, a9 III:24.6:25600, a1:50.1:32000, a7S III:12.1:102400, ZV-E1:12.1:102400, FX3:12.1:102400, a7R IV:61:32000, a7C:24.2:51200, a9 II:24.2:51200, a7 III:24.2:51200, a7R III:42.4:32000, a9:24.2:51200, a7R II:42.4:25600, a7S II:12.2:102400
Sony|E|35.8x23.9|2.8|a7 II:24.3:25600, a7R:36.4:25600, a7S:12.2:102400, a7:24.3:25600
Sony|E|23.3x15.5|1.8|a6700:26:32000, ZV-E10 II:26:32000, FX30:26:32000
Sony|E|23.5x15.6|2|a6600:24.2:32000, a6500:24.2:25600, a6400:24.2:32000, a6300:24.2:25600, a6100:24.2:32000, ZV-E10:24.2:32000
Sony|E|23.5x15.6|2.8|a6000:24.3:25600, a5100:24.3:25600, a5000:20.1:16000, NEX-7:24.3:16000, NEX-6:16.1:25600, NEX-5T:16.1:25600, NEX-5R:16.1:25600, NEX-5N:16.1:25600
Sony|A|35.9x24|2|a99 II:42.4:25600
Sony|A|35.8x23.9|3|a99:24.3:25600, a900:24.6:3200, a850:24.6:3200
Sony|A|23.5x15.6|3|a77 II:24.3:25600, a68:24.2:25600, a77:24.3:16000, a65:24.3:16000, a58:20.1:16000, a57:16.1:16000, a55:16.2:12800
Canon|RF|36x24|2|EOS R1:24.2:102400, EOS R3:24.1:102400, EOS R5 II:45:51200, EOS R5:45:51200, EOS R6 III:32.5:64000, EOS R6 V:32.5:64000, EOS R6 II:24.2:102400, EOS R6:20.1:102400, EOS R8 II:24.2:102400, EOS R8:24.2:102400
Canon|RF|36x24|2.6|EOS R:30.3:40000, EOS Ra:30.3:40000
Canon|RF|35.9x24|3|EOS RP:26.2:40000
Canon|RF|22.3x14.9|2|EOS R7:32.5:32000, EOS R10:24.2:32000, EOS R50:24.2:32000, EOS R50 V:24.2:32000
Canon|RF|22.3x14.9|2.8|EOS R100:24.1:12800
Canon|EF|36x24|2.4|EOS-1D X III:20.1:102400, EOS-1D X II:20.2:51200, EOS 5D IV:30.4:32000
Canon|EF|36x24|3|EOS-1D X:18.1:51200, EOS 6D II:26.2:40000, EOS 6D:20.2:25600, EOS 5DS:50.6:6400, EOS 5DS R:50.6:6400, EOS 5D III:22.3:25600, EOS 5D II:21.1:6400, EOS 5D:12.8:1600
Canon|EF|22.3x14.9|2.6|EOS 90D:32.5:25600, EOS 80D:24.2:16000, EOS 77D:24.2:25600, EOS 850D:24.1:25600, EOS 800D:24.2:25600, EOS 250D:24.1:25600, EOS 200D:24.2:25600, EOS 7D II:20.2:16000, EOS 70D:20.2:12800
Canon|EF|22.3x14.9|3.2|EOS 760D:24.2:12800, EOS 750D:24.2:12800, EOS 700D:18:12800, EOS 650D:18:12800, EOS 600D:18:6400, EOS 550D:18:6400, EOS 500D:15.1:3200, EOS 100D:18:12800, EOS 2000D:24.1:6400, EOS 4000D:18:6400, EOS 1300D:18:6400, EOS 1200D:18:6400, EOS 1100D:12.2:6400, EOS 7D:18:6400, EOS 60D:18:6400, EOS 60Da:18:6400, EOS 50D:15.1:3200, EOS 40D:10.1:1600
Canon|EFM|22.3x14.9|2.6|EOS M6 II:32.5:25600, EOS M50 II:24.1:25600, EOS M50:24.1:25600, EOS M200:24.1:25600, EOS M100:24.2:25600, EOS M6:24.2:25600, EOS M5:24.2:25600, EOS M3:24.2:12800, EOS M10:18:12800, EOS M:18:12800
Nikon|Z|35.9x23.9|1.8|Z9:45.7:25600, Z8:45.7:25600, Z6 III:24.5:64000, Z5 II:24.5:64000, Z5IIC:24.5:64000, Zf:24.5:64000, ZR:24.5:64000, Z7 II:45.7:25600, Z7:45.7:25600, Z6 II:24.5:51200, Z6:24.5:51200, Z5:24.3:51200
Nikon|Z|23.5x15.7|1.9|Z70:41:25600, Z50 II:20.9:51200, Z50:20.9:51200, Zfc:20.9:51200, Z30:20.9:51200
Nikon|F|35.9x23.9|2.2|D6:20.8:102400, D5:20.8:102400, D850:45.7:25600, D780:24.5:51200
Nikon|F|35.9x24|2.8|D810A:36.3:12800, D810:36.3:12800, D800:36.3:6400, D800E:36.3:6400, D750:24.3:12800, D610:24.3:6400, D600:24.3:6400, Df:16.2:12800, D4S:16.2:25600, D4:16.2:12800
Nikon|F|36x23.9|4|D3S:12.1:12800, D3X:24.5:1600, D3:12.1:6400, D700:12.1:6400
Nikon|F|23.5x15.7|2.2|D500:20.9:51200, D7500:20.9:51200
Nikon|F|23.5x15.6|2.6|D7200:24.2:25600, D7100:24.1:6400, D7000:16.2:6400, D5600:24.2:25600, D5500:24.2:25600, D5300:24.2:12800, D5200:24.1:6400, D5100:16.2:6400, D3500:24.2:25600, D3400:24.2:25600, D3300:24.2:12800, D3200:24.2:6400
Nikon|F|23.6x15.8|4|D3100:14.2:3200, D5000:12.3:3200, D90:12.3:3200, D300S:12.3:3200, D300:12.3:3200
Fujifilm|X|23.5x15.7|1.8|X-T6:40.2:12800, X-T5:40.2:12800, X-T50:40.2:12800, X-H2:40.2:12800, X-E5:40.2:12800, X-H2S:26.1:12800, X-S20:26.1:12800, X-S10:26.1:12800, X-M5:26.1:12800, X-T4:26.1:12800, X-T3:26.1:12800, X-T30 III:26.1:12800, X-T30 II:26.1:12800, X-T30:26.1:12800, X-Pro3:26.1:12800, X-E4:26.1:12800
Fujifilm|X|23.5x15.6|2.3|X-T2:24.3:12800, X-T20:24.3:12800, X-H1:24.3:12800, X-Pro2:24.3:12800, X-E3:24.3:12800, X-T200:24.2:12800, X-A7:24.2:12800, X-T100:24.2:12800
Fujifilm|X|23.6x15.6|2.8|X-T1:16.3:6400, X-T10:16.3:6400, X-E2:16.3:6400, X-E1:16.3:6400, X-Pro1:16.3:6400
Fujifilm|G|43.8x32.9|1.9|GFX100 II:101.8:12800, GFX100S II:101.8:12800, GFX100S:101.8:12800, GFX 100:101.8:12800, GFX 50S II:51.4:12800, GFX 50R:51.4:12800, GFX 50S:51.4:12800
Panasonic|L|35.6x23.8|1.9|Lumix S1 II:24.1:51200, Lumix S1R II:44.3:51200, Lumix S1 IIE:24.2:51200, Lumix S5 II:24.2:51200, Lumix S5 IIX:24.2:51200, Lumix S9:24.2:51200, Lumix S5:24.2:51200, Lumix S1:24.2:51200, Lumix S1H:24.2:51200, Lumix S1R:47.3:25600
Leica|L|36x24|2|SL3:60.3:100000, SL3-S:24.6:200000, SL2:47.3:50000, SL2-S:24.6:100000
Leica|L|36x24|3|SL:24:50000
Leica|L|23.6x15.7|2.8|CL:24.2:50000, TL2:24.2:50000
Sigma|L|35.9x23.9|2|fp:24.6:25600, BF:24.6:102400
Sigma|L|36x24|2|fp L:61:25600
Panasonic|M43|17.3x13|1.8|Lumix G9 II:25.2:25600, Lumix GH7:25.2:25600, Lumix GH6:25.2:25600, Lumix GH5 II:20.3:25600, Lumix GH5S:10.2:51200, Lumix GH5:20.3:25600, Lumix G9:20.3:25600, Lumix G97:20.3:25600, Lumix G91:20.3:25600, Lumix G100D:20.3:25600, Lumix G100:20.3:25600, Lumix GX9:20.3:25600
Panasonic|M43|17.3x13|2.5|Lumix GH4:16.1:25600, Lumix G81:16:25600, Lumix GX80:16:25600, Lumix GX8:20.3:25600, Lumix G70:16:25600, Lumix GX7:16:25600, Lumix GF7:16:25600
OM System|M43|17.4x13|1.8|OM-1 II:20.4:25600, OM-1:20.4:25600, OM-3:20.4:25600, OM-5 II:20.4:25600, OM-5:20.4:25600, PEN:20.4:25600
Olympus|M43|17.4x13|2|E-M1 III:20.4:25600, E-M1X:20.4:25600, E-M1 II:20.4:25600, E-M5 III:20.4:25600, E-M10 IV:20.3:25600, PEN-F:20.3:25600, E-P7:20.3:25600
Olympus|M43|17.3x13|2.6|E-M1:16.3:25600, E-M5 II:16.1:25600, E-M5:16.1:25600, E-M10 III:16.1:25600, E-M10 II:16.1:25600, E-M10:16.1:25600, E-PL9:16.1:25600, E-PL8:16.1:25600
Pentax|K|35.9x24|2.5|K-1 II:36.4:102400, K-1:36.4:102400
Pentax|K|23.3x15.5|2|K-3 III:25.7:102400
Pentax|K|23.5x15.6|2.6|KF:24.2:102400, KP:24.3:102400, K-70:24.2:102400, K-3 II:24.4:51200, K-3:24.4:51200, K-S2:20.1:51200, K-50:16.3:51200, K-5 II:16.3:51200, K-5:16.3:12800
Samsung|NX|23.5x15.7|2.2|NX1:28.2:25600, NX500:28.2:25600
'''
# Fest eingebautes Objektiv: Marke | Modell | Sensor | MP | ISO | Rauschen | Brennweite von-bis | Blende von-bis | kleinste Blende
FEST = '''
Fujifilm|X100VI|23.5x15.7|40.2|12800|1.8|23|2|16
Fujifilm|X100V|23.5x15.6|26.1|12800|1.8|23|2|16
Fujifilm|X100F|23.5x15.6|24.3|12800|2.3|23|2|16
Fujifilm|X100T|23.6x15.8|16.3|6400|2.8|23|2|16
Fujifilm|GFX100RF|43.8x32.9|101.8|12800|1.9|35|4|22
Leica|Q3|36x24|60.3|100000|2|28|1.7|16
Leica|Q3 43|36x24|60.3|100000|2|43|2|16
Leica|Q2|36x24|47.3|50000|2|28|1.7|16
Leica|Q|36x24|24.2|50000|2.8|28|1.7|16
Ricoh|GR IV|23.3x15.5|25.7|102400|1.9|18.3|2.8|16
Ricoh|GR IVx|23.3x15.5|25.7|102400|1.9|26.1|2.8|16
Ricoh|GR III|23.5x15.6|24.2|102400|2.2|18.3|2.8|16
Ricoh|GR IIIx|23.5x15.6|24.2|102400|2.2|26.1|2.8|16
Ricoh|GR II|23.7x15.7|16.2|25600|2.8|18.3|2.8|16
Sony|RX1R III|35.7x23.8|61|32000|1.8|35|2|22
Sony|RX1R II|35.9x24|42.4|25600|1.9|35|2|22
Sony|RX100 VII|13.2x8.8|20.1|12800|2|9-72|2.8-4.5|11
Sony|RX100 VA|13.2x8.8|20.1|12800|2|8.8-25.7|1.8-2.8|11
Sony|RX100 III|13.2x8.8|20.1|12800|2.4|8.8-25.7|1.8-2.8|11
Sony|RX10 IV|13.2x8.8|20.1|12800|2|8.8-220|2.4-4|16
Canon|PowerShot G7 X III|13.2x8.8|20.1|12800|2|8.8-36.8|1.8-2.8|11
Canon|PowerShot G7 X II|13.2x8.8|20.1|12800|2.4|8.8-36.8|1.8-2.8|11
Canon|PowerShot G1 X III|22.3x14.9|24.2|25600|2.6|15-45|2.8-5.6|16
Panasonic|Lumix FZ1000 II|13.2x8.8|20.1|12800|2.2|9.1-146|2.8-4|11
Handy|iPhone 18 Pro|9.8x7.3|48|6400|1.5|6.8|1.48|4
Handy|iPhone 17 Pro|9.8x7.3|48|6400|1.5|6.8|1.78|1.78
Handy|iPhone 16 Pro|9.8x7.3|48|6400|1.5|6.8|1.78|1.78
Handy|iPhone 15 Pro|9.8x7.3|48|6400|1.5|6.8|1.78|1.78
Handy|iPhone 14 Pro|9.8x7.3|48|6400|1.6|6.9|1.78|1.78
Handy|iPhone 16 und 17|8.2x6.1|48|6400|1.5|6|1.6|1.6
Handy|iPhone 15|8.2x6.1|48|6400|1.5|6|1.6|1.6
Handy|iPhone 13 Pro|7.6x5.7|12|6400|1.6|5.7|1.5|1.5
Handy|Samsung Galaxy S25 Ultra|9.8x7.4|200|3200|1.5|6.3|1.7|1.7
Handy|Samsung Galaxy S24 Ultra|9.8x7.4|200|3200|1.5|6.3|1.7|1.7
Handy|Samsung Galaxy S23 Ultra|9.8x7.4|200|3200|1.5|6.3|1.7|1.7
Handy|Samsung Galaxy S24 und S25|8.2x6.1|50|3200|1.5|5.4|1.8|1.8
Handy|Google Pixel 10 Pro|9.8x7.4|50|6400|1.5|6.9|1.68|1.68
Handy|Google Pixel 9 Pro|9.8x7.4|50|6400|1.5|6.9|1.68|1.68
Handy|Google Pixel 8 Pro|9.8x7.4|50|6400|1.5|6.9|1.68|1.68
'''
# Eigene Objektivliste: Marke | Bajonette | c = nur für APS-C | Name Brennweite/Blende Zusatz
OBJ = '''
Sony|E||FE 12-24/2.8 GM, FE 12-24/4 G, FE 14/1.8 GM, FE 16/1.8 G, FE 16-25/2.8 G, FE 16-35/2.8 GM, FE 16-35/2.8 GM II, FE PZ 16-35/4 G, FE 16-35/4 ZA OSS, FE 20/1.8 G, FE 20-70/4 G, FE 24/1.4 GM, FE 24/2.8 G, FE 24-50/2.8 G, FE 24-70/2.8 GM, FE 24-70/2.8 GM II, FE 24-70/4 ZA OSS, FE 24-105/4 G OSS, FE 28/2, FE 28-60/4-5.6, FE 28-70/2 GM, FE 28-70/3.5-5.6 OSS, FE 35/1.4 GM, FE 35/1.8, FE 40/2.5 G, FE 50/1.2 GM, FE 50/1.4 GM, FE 50/1.8, FE 50/2.5 G, FE 50-150/2 GM, FE 55/1.8 ZA, FE 70-200/2.8 GM OSS, FE 70-200/2.8 GM OSS II, FE 70-200/4 G OSS, FE 70-200/4 Macro G OSS II, FE 70-300/4.5-5.6 G OSS, FE 85/1.4 GM, FE 85/1.4 GM II, FE 85/1.8, FE 90/2.8 Macro G OSS, FE 100/2.8 Macro GM OSS, FE 100-400/4.5-5.6 GM OSS, FE 135/1.8 GM, FE 200-600/5.6-6.3 G OSS, FE 300/2.8 GM OSS, FE 400/2.8 GM OSS, FE 400-800/6.3-8 G OSS, FE 600/4 GM OSS
Sony|E|c|E 10-18/4 OSS, E PZ 10-20/4 G, E 11/1.8, E 15/1.4 G, E 16/2.8, E PZ 16-50/3.5-5.6 OSS, E 16-55/2.8 G, E 16-70/4 ZA OSS, E PZ 18-105/4 G OSS, E 18-135/3.5-5.6 OSS, E 20/2.8, E 24/1.8 ZA, E 30/3.5 Macro, E 35/1.8 OSS, E 50/1.8 OSS, E 55-210/4.5-6.3 OSS, E 70-350/4.5-6.3 G OSS
Sigma|E,L||14/1.4 DG DN Art, 14-24/2.8 DG DN Art, 15/1.4 DG DN Fisheye Art, 16-28/2.8 DG DN, 17/4 DG DN, 20/1.4 DG DN Art, 20/2 DG DN, 24/1.4 DG DN Art, 24/2 DG DN, 24/3.5 DG DN, 24-70/2.8 DG DN Art, 24-70/2.8 DG DN II Art, 28-45/1.8 DG DN Art, 28-70/2.8 DG DN, 28-105/2.8 DG DN Art, 35/1.2 DG DN Art, 35/1.4 DG DN Art, 35/2 DG DN, 45/2.8 DG DN, 50/1.2 DG DN Art, 50/1.4 DG DN Art, 50/2 DG DN, 60-600/4.5-6.3 DG DN OS, 65/2 DG DN, 70-200/2.8 DG DN OS, 85/1.4 DG DN Art, 90/2.8 DG DN, 100-400/5-6.3 DG DN OS, 105/2.8 DG DN Macro Art, 135/1.4 DG Art, 150-600/5-6.3 DG DN OS, 300-600/4 DG OS, 500/5.6 DG DN OS
Sigma|E,L,X,RF|c|10-18/2.8 DC DN, 12/1.4 DC, 16/1.4 DC DN, 17-40/1.8 DC Art, 18-50/2.8 DC DN, 23/1.4 DC DN, 30/1.4 DC DN, 56/1.4 DC DN
Sigma|Z,M43|c|16/1.4 DC DN, 30/1.4 DC DN, 56/1.4 DC DN
Sigma|EF,F||14/1.8 DG HSM Art, 14-24/2.8 DG HSM Art, 20/1.4 DG HSM Art, 24/1.4 DG HSM Art, 24-35/2 DG HSM Art, 28/1.4 DG HSM Art, 35/1.4 DG HSM Art, 40/1.4 DG HSM Art, 50/1.4 DG HSM Art, 85/1.4 DG HSM Art, 105/1.4 DG HSM Art, 135/1.8 DG HSM Art, 100-400/5-6.3 DG OS HSM, 150-600/5-6.3 DG OS HSM
Tamron|E||16-30/2.8 Di III VXD G2, 17-28/2.8 Di III RXD, 17-50/4 Di III VXD, 20/2.8 Di III OSD, 20-40/2.8 Di III VXD, 24/2.8 Di III OSD, 25-200/2.8-5.6 Di III VXD G2, 28-75/2.8 Di III RXD, 28-75/2.8 Di III VXD G2, 28-200/2.8-5.6 Di III RXD, 35/2.8 Di III OSD, 35-150/2-2.8 Di III VXD, 50-300/4.5-6.3 Di III VC VXD, 50-400/4.5-6.3 Di III VC VXD, 70-180/2.8 Di III VXD, 70-180/2.8 Di III VC VXD G2, 70-300/4.5-6.3 Di III RXD, 90/2.8 Di III Macro VXD, 150-500/5-6.7 Di III VC VXD
Tamron|Z||16-30/2.8 Di III VXD G2, 28-75/2.8 Di III VXD G2, 35-150/2-2.8 Di III VXD, 50-400/4.5-6.3 Di III VC VXD, 70-180/2.8 Di III VC VXD G2, 70-300/4.5-6.3 Di III RXD, 90/2.8 Di III Macro VXD, 150-500/5-6.7 Di III VC VXD
Tamron|E,X,RF|c|11-20/2.8 Di III-A RXD, 18-300/3.5-6.3 Di III-A VC VXD
Tamron|E,X|c|17-70/2.8 Di III-A VC RXD
Tamron|EF,F||SP 15-30/2.8 Di VC USD, SP 15-30/2.8 Di VC USD G2, 17-35/2.8-4 Di OSD, SP 24-70/2.8 Di VC USD G2, SP 35/1.4 Di USD, SP 45/1.8 Di VC USD, SP 70-200/2.8 Di VC USD G2, SP 85/1.8 Di VC USD, 100-400/4.5-6.3 Di VC USD, SP 150-600/5-6.3 Di VC USD G2
Samyang|E||AF 12/2 , AF 14/2.8 FE, AF 14-24/2.8 FE, AF 18/2.8 FE, AF 24/1.8 FE, AF 24/2.8 FE, AF 24-70/2.8 FE, AF 35/1.4 FE, AF 35/1.8 FE, AF 35-150/2-2.8 FE, AF 45/1.8 FE, AF 50/1.4 FE, AF 75/1.8 FE, AF 85/1.4 FE, AF 135/1.8 FE
Samyang|E,X,M43,EFM,RF|c|12/2 NCS CS
Samyang|E,EF,F,A,K,X,M43,RF,Z||14/2.8 ED AS IF UMC
Samyang|E,EF,F,A,K,X,M43||24/1.4 ED AS UMC, 35/1.4 AS UMC, 85/1.4 AS IF UMC, 135/2 ED UMC
Samyang|EF,F||XP 10/3.5, XP 14/2.4
Samyang|E,X,M43,EFM|c|21/1.4 ED AS UMC CS
Samyang|E,X,M43,EF,F,K,A|c|16/2 ED AS UMC CS, 10/2.8 ED AS NCS CS
Samyang|M43|c|7.5/3.5 UMC Fisheye
Viltrox|E,Z,L||AF 16/1.8, AF 14/4 , AF 20/2.8, AF 24/1.8, AF 28/4.5, AF 35/1.2 LAB, AF 35/1.8, AF 40/2.5, AF 50/1.4 Pro, AF 50/2, AF 85/1.4 Pro, AF 135/1.8 LAB
Viltrox|E,Z,X|c|AF 9/2.8, AF 13/1.4, AF 15/1.7, AF 23/1.4, AF 25/1.7, AF 27/1.2 Pro, AF 33/1.4, AF 35/1.7, AF 56/1.2 Pro, AF 56/1.4, AF 75/1.2 Pro
Laowa|E,Z,L,RF||9/5.6 W-Dreamer, 10/2.8 Zero-D, 11/4.5 FF RL, 12/2.8 Zero-D Lite, 14/4 FF RL, 15/2 Zero-D, 15/4.5 Zero-D Shift, 12-24/5.6
Laowa|EF,F||12/2.8 Zero-D, 15/2 Zero-D
Laowa|E,X,M43,EFM,Z,RF,L|c|9/2.8 Zero-D
Laowa|M43|c|6/2 Zero-D, 7.5/2, 10/2 Zero-D
Voigtländer|E||Super Wide-Heliar 15/4.5, Ultra Wide-Heliar 12/5.6, Hyper Wide-Heliar 10/5.6, Nokton 21/1.4, Nokton 35/1.4, Nokton 40/1.2, Nokton 50/1.2, Apo-Lanthar 35/2, Apo-Lanthar 50/2, Macro Apo-Lanthar 65/2
Zeiss|E||Batis 18/2.8, Batis 25/2, Batis 40/2, Batis 85/1.8, Batis 135/2.8, Loxia 21/2.8, Loxia 25/2.4, Loxia 35/2, Loxia 50/2, Loxia 85/2.4
Zeiss|EF,F||Milvus 15/2.8, Milvus 18/2.8, Milvus 21/2.8, Milvus 25/1.4, Milvus 35/1.4, Milvus 50/1.4, Milvus 85/1.4, Milvus 135/2, Otus 28/1.4, Otus 55/1.4, Otus 85/1.4
Zeiss|E,X|c|Touit 12/2.8, Touit 32/1.8, Touit 50/2.8 Macro
Canon|RF||RF 10-20/4 L IS STM, RF 14/1.4 L VCM, RF 14-35/4 L IS USM, RF 15-30/4.5-6.3 IS STM, RF 15-35/2.8 L IS USM, RF 16/2.8 STM, RF 16-28/2.8 IS STM, RF 20/1.4 L VCM, RF 20-50/4 L IS USM PZ, RF 24/1.4 L VCM, RF 24/1.8 Macro IS STM, RF 24-50/4.5-6.3 IS STM, RF 24-70/2.8 L IS USM, RF 24-105/2.8 L IS USM Z, RF 24-105/4 L IS USM, RF 24-105/4-7.1 IS STM, RF 24-240/4-6.3 IS USM, RF 28/2.8 STM, RF 28-70/2 L USM, RF 28-70/2.8 IS STM, RF 35/1.4 L VCM, RF 35/1.8 Macro IS STM, RF 45/1.2 STM, RF 50/1.2 L USM, RF 50/1.4 L VCM, RF 50/1.8 STM, RF 70-200/2.8 L IS USM, RF 70-200/2.8 L IS USM Z, RF 70-200/4 L IS USM, RF 75-300/4-5.6, RF 85/1.2 L USM, RF 85/1.4 L VCM, RF 85/2 Macro IS STM, RF 100/2.8 L Macro IS USM, RF 100-300/2.8 L IS USM, RF 100-400/5.6-8 IS USM, RF 100-500/4.5-7.1 L IS USM, RF 135/1.8 L IS USM, RF 200-800/6.3-9 IS USM, RF 400/2.8 L IS USM, RF 600/4 L IS USM, RF 600/11 IS STM, RF 800/5.6 L IS USM, RF 800/11 IS STM
Canon|RF|c|RF-S 10-18/4.5-6.3 IS STM, RF-S 14-30/4-6.3 IS STM PZ, RF-S 18-45/4.5-6.3 IS STM, RF-S 18-150/3.5-6.3 IS STM, RF-S 55-210/5-7.1 IS STM
Canon|EFM|c|EF-M 11-22/4-5.6 IS STM, EF-M 15-45/3.5-6.3 IS STM, EF-M 18-55/3.5-5.6 IS STM, EF-M 18-150/3.5-6.3 IS STM, EF-M 22/2 STM, EF-M 28/3.5 Macro IS STM, EF-M 32/1.4 STM, EF-M 55-200/4.5-6.3 IS STM
Canon|EF||EF 11-24/4 L USM, EF 14/2.8 L II USM, EF 16-35/2.8 L II USM, EF 16-35/2.8 L III USM, EF 16-35/4 L IS USM, EF 17-40/4 L USM, EF 20/2.8 USM, EF 24/1.4 L II USM, EF 24/2.8 IS USM, EF 24-70/2.8 L II USM, EF 24-70/4 L IS USM, EF 24-105/4 L IS USM, EF 24-105/4 L IS II USM, EF 28/1.8 USM, EF 35/1.4 L II USM, EF 35/2 IS USM, EF 40/2.8 STM, EF 50/1.2 L USM, EF 50/1.4 USM, EF 50/1.8 STM, EF 50/1.8 II, EF 70-200/2.8 L IS II USM, EF 70-200/2.8 L IS III USM, EF 70-200/4 L IS USM, EF 70-300/4-5.6 IS II USM, EF 85/1.2 L II USM, EF 85/1.4 L IS USM, EF 85/1.8 USM, EF 100/2 USM, EF 100/2.8 L Macro IS USM, EF 100-400/4.5-5.6 L IS II USM, EF 135/2 L USM, EF 200/2.8 L II USM, EF 300/4 L IS USM, EF 400/5.6 L USM
Canon|EF|c|EF-S 10-18/4.5-5.6 IS STM, EF-S 10-22/3.5-4.5 USM, EF-S 15-85/3.5-5.6 IS USM, EF-S 17-55/2.8 IS USM, EF-S 18-55/3.5-5.6 IS STM, EF-S 18-55/4-5.6 IS STM, EF-S 18-135/3.5-5.6 IS USM, EF-S 24/2.8 STM, EF-S 55-250/4-5.6 IS STM
Nikon|Z||Nikkor Z 14-24/2.8 S, Nikkor Z 14-30/4 S, Nikkor Z 17-28/2.8, Nikkor Z 20/1.8 S, Nikkor Z 24/1.8 S, Nikkor Z 24-50/4-6.3, Nikkor Z 24-70/2.8 S, Nikkor Z 24-70/2.8 S II, Nikkor Z 24-70/4 S, Nikkor Z 24-120/4 S, Nikkor Z 24-200/4-6.3 VR, Nikkor Z 26/2.8, Nikkor Z 28/2.8, Nikkor Z 28-75/2.8, Nikkor Z 28-135/4 PZ, Nikkor Z 28-400/4-8 VR, Nikkor Z 35/1.2 S, Nikkor Z 35/1.4, Nikkor Z 35/1.8 S, Nikkor Z 40/2, Nikkor Z 50/1.2 S, Nikkor Z 50/1.4, Nikkor Z 50/1.8 S, Nikkor Z MC 50/2.8, Nikkor Z 58/0.95 S Noct, Nikkor Z 70-180/2.8, Nikkor Z 70-200/2.8 VR S, Nikkor Z 85/1.2 S, Nikkor Z 85/1.8 S, Nikkor Z MC 105/2.8 VR S, Nikkor Z 100-400/4.5-5.6 VR S, Nikkor Z 135/1.8 S Plena, Nikkor Z 180-600/5.6-6.3 VR, Nikkor Z 400/2.8 TC VR S, Nikkor Z 400/4.5 VR S, Nikkor Z 600/4 TC VR S, Nikkor Z 600/6.3 VR S, Nikkor Z 800/6.3 VR S
Nikon|Z|c|Nikkor Z DX 12-28/3.5-5.6 PZ VR, Nikkor Z DX 16-50/2.8 VR, Nikkor Z DX 16-50/3.5-6.3 VR, Nikkor Z DX 18-140/3.5-6.3 VR, Nikkor Z DX 24/1.7, Nikkor Z DX MC 35/1.7, Nikkor Z DX 50-250/4.5-6.3 VR
Nikon|F||AF-S 14-24/2.8 G ED, AF-S 16-35/4 G ED VR, AF-S 18-35/3.5-4.5 G ED, AF-S 20/1.8 G ED, AF-S 24/1.4 G ED, AF-S 24/1.8 G ED, AF-S 24-70/2.8 G ED, AF-S 24-70/2.8 E ED VR, AF-S 24-120/4 G ED VR, AF-S 28/1.4 E ED, AF-S 28/1.8 G, AF-S 35/1.4 G, AF-S 35/1.8 G ED, AF-S 50/1.4 G, AF-S 50/1.8 G, AF-S 70-200/2.8 G ED VR II, AF-S 70-200/2.8 E FL ED VR, AF-S 70-200/4 G ED VR, AF-P 70-300/4.5-5.6 E ED VR, AF-S 80-400/4.5-5.6 G ED VR, AF-S 85/1.4 G, AF-S 85/1.8 G, AF-S 105/1.4 E ED, AF-S VR 105/2.8 G Micro, AF-S 200-500/5.6 E ED VR, AF-S 300/4 E PF ED VR, AF-S 500/5.6 E PF ED VR
Nikon|F|c|AF-P DX 10-20/4.5-5.6 G VR, AF-S DX 10-24/3.5-4.5 G ED, AF-S DX 12-24/4 G, AF-S DX 16-80/2.8-4 E VR, AF-S DX 16-85/3.5-5.6 G VR, AF-S DX 17-55/2.8 G, AF-P DX 18-55/3.5-5.6 G VR, AF-S DX 18-105/3.5-5.6 G VR, AF-S DX 18-140/3.5-5.6 G VR, AF-S DX 18-200/3.5-5.6 G VR II, AF-S DX 35/1.8 G, AF-P DX 70-300/4.5-6.3 G VR
Tokina|EF,F|c|AT-X 11-16/2.8 Pro DX II, AT-X 11-20/2.8 Pro DX, atx-i 11-16/2.8 CF, AT-X 12-28/4 Pro DX
Tokina|EF,F||AT-X 16-28/2.8 Pro FX, opera 16-28/2.8 FF
Tokina|E||FiRIN 20/2 FE MF, FiRIN 20/2 FE AF
Tokina|E,X|c|atx-m 11-18/2.8, atx-m 23/1.4, atx-m 33/1.4, atx-m 56/1.4
Fujifilm|X|c|XF 8/3.5 R WR, XF 8-16/2.8 R LM WR, XF 10-24/4 R OIS, XF 10-24/4 R OIS WR, XF 14/2.8 R, XC 13-33/3.5-6.3 OIS, XC 15-45/3.5-5.6 OIS PZ, XF 16/1.4 R WR, XF 16/2.8 R WR, XF 16-50/2.8-4.8 R LM WR, XF 16-55/2.8 R LM WR, XF 16-55/2.8 R LM WR II, XF 16-80/4 R OIS WR, XF 18/1.4 R LM WR, XF 18/2 R, XF 18-55/2.8-4 R LM OIS, XF 18-120/4 LM PZ WR, XF 18-135/3.5-5.6 R LM OIS WR, XF 23/1.4 R, XF 23/1.4 R LM WR, XF 23/2 R WR, XF 23/2.8 R WR, XF 27/2.8 R WR, XF 30/2.8 R LM WR Macro, XF 33/1.4 R LM WR, XF 35/1.4 R, XF 35/2 R WR, XC 35/2, XF 50/1 R WR, XF 50/2 R WR, XF 50-140/2.8 R LM OIS WR, XF 55-200/3.5-4.8 R LM OIS, XF 56/1.2 R, XF 56/1.2 R WR, XF 60/2.4 R Macro, XF 70-300/4-5.6 R LM OIS WR, XF 80/2.8 R LM OIS WR Macro, XF 90/2 R LM WR, XF 100-400/4.5-5.6 R LM OIS WR, XF 150-600/5.6-8 R LM OIS WR, XF 200/2 R LM OIS WR, XF 400/4.5 R LM OIS WR, XF 500/5.6 R LM OIS WR
Fujifilm|G||GF 20-35/4 R WR, GF 23/4 R LM WR, GF 30/3.5 R WR, GF 32-64/4 R LM WR, GF 35-70/4.5-5.6 WR, GF 45/2.8 R WR, GF 45-100/4 R LM OIS WR, GF 50/3.5 R LM WR, GF 55/1.7 R WR, GF 63/2.8 R WR, GF 80/1.7 R WR, GF 100-200/5.6 R LM OIS WR, GF 110/2 R LM WR, GF 120/4 R LM OIS WR Macro, GF 250/4 R LM OIS WR, GF 500/5.6 R LM OIS WR
Panasonic|L||Lumix S 14-28/4-5.6 Macro, Lumix S Pro 16-35/4, Lumix S 18/1.8, Lumix S 18-40/4.5-6.3, Lumix S 20-60/3.5-5.6, Lumix S 24/1.8, Lumix S 24-60/2.8, Lumix S Pro 24-70/2.8, Lumix S 24-105/4 Macro OIS, Lumix S 26/8, Lumix S 28-200/4-7.1 Macro OIS, Lumix S 35/1.8, Lumix S 50/1.8, Lumix S Pro 50/1.4, Lumix S Pro 70-200/2.8 OIS, Lumix S Pro 70-200/4 OIS, Lumix S 70-300/4.5-5.6 Macro OIS, Lumix S 85/1.8, Lumix S 100/2.8 Macro, Lumix S 100-500/5-7.1 OIS
Leica|L||Super-Vario-Elmarit-SL 14-24/2.8, Super-Vario-Elmar-SL 16-35/3.5-4.5, Super-APO-Summicron-SL 21/2, Vario-Elmarit-SL 24-70/2.8, Vario-Elmarit-SL 24-90/2.8-4, APO-Summicron-SL 28/2, APO-Summicron-SL 35/2, APO-Summicron-SL 50/2, Summilux-SL 50/1.4, APO-Summicron-SL 75/2, APO-Summicron-SL 90/2, APO-Vario-Elmarit-SL 90-280/2.8-4
Panasonic|M43|c|Lumix G Vario 7-14/4, Leica DG Vario-Elmarit 8-18/2.8-4, Lumix G Fisheye 8/3.5, Leica DG Summilux 9/1.7, Leica DG Vario-Summilux 10-25/1.7, Leica DG Summilux 12/1.4, Lumix G X Vario 12-35/2.8 II, Leica DG Vario-Elmarit 12-35/2.8, Leica DG Vario-Elmarit 12-60/2.8-4, Lumix G Vario 12-60/3.5-5.6, Lumix G Vario 14-42/3.5-5.6 II, Lumix G 14/2.5 II, Leica DG Summilux 15/1.7, Lumix G 20/1.7 II, Leica DG Summilux 25/1.4 II, Lumix G 25/1.7, Leica DG Vario-Summilux 25-50/1.7, Lumix G X Vario 35-100/2.8 II, Lumix G 42.5/1.7, Leica DG Nocticron 42.5/1.2, Leica DG Vario-Elmarit 50-200/2.8-4, Lumix G Vario 100-300/4-5.6 II, Leica DG Vario-Elmar 100-400/4-6.3 II, Leica DG Elmarit 200/2.8
OM System|M43|c|M.Zuiko 7-14/2.8 Pro, M.Zuiko 8/1.8 Fisheye Pro, M.Zuiko 8-25/4 Pro, M.Zuiko 9-18/4-5.6 II, M.Zuiko 12/2, M.Zuiko 12-40/2.8 Pro II, M.Zuiko 12-45/4 Pro, M.Zuiko 12-100/4 IS Pro, M.Zuiko 14-42/3.5-5.6 EZ, M.Zuiko 14-150/4-5.6 II, M.Zuiko 17/1.2 Pro, M.Zuiko 17/1.8 II, M.Zuiko 20/1.4 Pro, M.Zuiko 25/1.2 Pro, M.Zuiko 25/1.8 II, M.Zuiko 40-150/2.8 Pro, M.Zuiko 40-150/4 Pro, M.Zuiko 40-150/4-5.6 R, M.Zuiko 45/1.2 Pro, M.Zuiko 45/1.8, M.Zuiko 50-200/2.8 IS Pro, M.Zuiko 60/2.8 Macro, M.Zuiko 75/1.8, M.Zuiko 75-300/4.8-6.7 II, M.Zuiko 90/3.5 Macro IS Pro, M.Zuiko 100-400/5-6.3 IS II, M.Zuiko 150-400/4.5 TC1.25x IS Pro, M.Zuiko 150-600/5-6.3 IS, M.Zuiko 300/4 IS Pro
Pentax|K||HD D FA 15-30/2.8 ED SDM WR, HD FA 21/2.4 ED Limited, HD D FA 24-70/2.8 ED SDM WR, HD D FA 28-105/3.5-5.6 ED DC WR, HD FA 31/1.8 Limited, HD FA 35/2, HD FA 43/1.9 Limited, HD D FA 50/1.4 SDM AW, HD D FA 70-210/4 ED SDM WR, HD FA 77/1.8 Limited, HD D FA 85/1.4 SDM AW, HD D FA 150-450/4.5-5.6 ED DC AW
Pentax|K|c|HD DA 11-18/2.8 ED DC AW, DA 12-24/4 ED AL, DA 14/2.8 ED IF, HD DA 15/4 ED AL Limited, HD DA 16-50/2.8 ED PLM AW, HD DA 16-85/3.5-5.6 ED DC WR, DA 18-55/3.5-5.6 AL WR, HD DA 20-40/2.8-4 ED Limited DC WR, DA 35/2.4 AL, DA 50/1.8, HD DA 55-300/4.5-6.3 ED PLM WR
Sony|A||Distagon T* 24/2 ZA SSM, Vario-Sonnar T* 16-35/2.8 ZA SSM II, Vario-Sonnar T* 24-70/2.8 ZA SSM II, 35/1.4 G, 50/1.4, 70-200/2.8 G SSM II, 70-300/4.5-5.6 G SSM II, 70-400/4-5.6 G SSM II, Planar T* 85/1.4 ZA, Sonnar T* 135/1.8 ZA
Sony|A|c|DT 11-18/4.5-5.6, DT 16-50/2.8 SSM, DT 18-55/3.5-5.6 SAM II, DT 35/1.8 SAM, DT 50/1.8 SAM
Samsung|NX|c|NX 10/3.5 Fisheye, NX 12-24/4-5.6 ED, NX 16/2.4, NX 16-50/2-2.8 S ED OIS, NX 18-55/3.5-5.6 OIS III, NX 20/2.8, NX 30/2, NX 45/1.8, NX 50-150/2.8 S ED OIS, NX 85/1.4 ED SSA
'''
# Astrokameras: Marke | c Farbe oder m Schwarzweiß | Sensor | MP | Ausleserauschen bei hohem Gain | empfohlener Gain (leer: HCG-Modus) | Modelle
ASTRO = '''
ZWO|c|36x24|61.2|1.5|100|ASI6200MC Pro
ZWO|m|36x24|61.2|1.5|100|ASI6200MM Pro
ZWO|c|36x24|24.4|1.1|140|ASI2400MC Pro
ZWO|m|43.9x32.9|102|1.5||ASI461MM Pro
ZWO|c|23.5x15.7|26|1.3|100|ASI2600MC Pro, ASI2600MC Duo, ASI2600MC Air
ZWO|m|23.5x15.7|26|1.3|100|ASI2600MM Pro, ASI2600MM Duo
ZWO|c|23.6x15.6|16|2.3|90|ASI071MC Pro
ZWO|c|19.1x13|11.7|1.4|120|ASI294MC Pro, ASI294MC
ZWO|m|19.1x13|11.7|1.4|120|ASI294MM Pro
ZWO|m|17.7x13.4|16.4|1.6|139|ASI1600MM Pro
ZWO|c|11.3x11.3|9|1.3|100|ASI533MC Pro
ZWO|m|11.3x11.3|9|1.3|100|ASI533MM Pro
ZWO|c|13.2x8.8|20.2|1.8|111|ASI183MC Pro, ASI183MC
ZWO|m|13.2x8.8|20.2|1.8|111|ASI183MM Pro, ASI183MM
ZWO|c|11.2x6.3|8.3|0.8|252|ASI585MC Pro, ASI585MC
ZWO|m|11.2x6.3|8.3|0.8|252|ASI585MM Pro
ZWO|c|11.2x6.3|8.3|0.9||ASI485MC
ZWO|c|11.1x6.3|2.1|1||ASI482MC
ZWO|m|14.5x9.9|1.8|2.5||ASI432MM
ZWO|m|11.3x7.1|2.3|3.5||ASI174MM
ZWO|c|7.8x4.5|4.2|0.7||ASI664MC
ZWO|c|7.7x4.3|8.3|0.7||ASI678MC
ZWO|m|7.7x4.3|8.3|0.7||ASI678MM
ZWO|c|7.1x7.1|12.6|0.7||ASI676MC
ZWO|c|7.4x5|6.4|1.5||ASI178MC
ZWO|m|7.4x5|6.4|1.5||ASI178MM
ZWO|c|5.6x3.2|2.1|0.7||ASI662MC, ASI462MC
ZWO|m|5.6x3.2|2.1|1||ASI290MM
ZWO|c|5.6x3.2|8.3|0.8||ASI715MC
ZWO|c|4.8x3.6|1.2|0.8||ASI224MC
ZWO|c|4.8x3.6|1.2|6||ASI120MC-S
QHYCCD|c|36x24|61.2|1.6||QHY600C
QHYCCD|m|36x24|61.2|1.6||QHY600M
QHYCCD|c|36x24|24.4|1.2||QHY410C
QHYCCD|m|43.9x32.9|102|1.6||QHY461M
QHYCCD|c|23.5x15.7|26|1.3||QHY268C, miniCAM26C
QHYCCD|m|23.5x15.7|26|1.3||QHY268M
QHYCCD|c|19.1x13|11.7|1.4||QHY294C Pro
QHYCCD|m|19.1x13|11.7|1.4||QHY294M Pro
QHYCCD|c|11.3x11.3|9|1.3||QHY533C
QHYCCD|m|11.3x11.3|9|1.3||QHY533M
QHYCCD|c|13.2x8.8|20.2|1.8||QHY183C
QHYCCD|m|13.2x8.8|20.2|1.8||QHY183M
QHYCCD|c|11.2x6.3|8.3|0.8||QHY5III585C
QHYCCD|m|11.2x6.3|8.3|0.8||miniCAM8M
QHYCCD|c|7.7x4.3|8.3|0.7||QHY5III678C
QHYCCD|c|5.6x3.2|2.1|0.7||QHY5III462C
QHYCCD|c|5.6x3.2|8.3|0.8||QHY5III715C
Player One|c|36x24|61.2|1.5||Zeus-C Pro
Player One|m|36x24|61.2|1.5||Zeus-M Pro
Player One|c|23.5x15.7|26|1.3||Poseidon-C Pro
Player One|m|23.5x15.7|26|1.3||Poseidon-M Pro
Player One|c|19.1x13|11.7|1.4||Artemis-C Pro
Player One|m|19.1x13|11.7|1.4||Artemis-M Pro
Player One|c|11.3x11.3|9|1.3||Ares-C Pro, Saturn-C SQR
Player One|m|11.3x11.3|9|1.3||Ares-M Pro, Saturn-M SQR
Player One|c|11.2x6.3|8.3|0.8||Uranus-C Pro, Uranus-C
Player One|c|5.6x3.2|2.1|0.7||Mars-C II, Mars-C
ToupTek|c|23.5x15.7|26|1.3||ATR2600C
ToupTek|m|23.5x15.7|26|1.3||ATR2600M
ToupTek|c|11.3x11.3|9|1.3||ATR533C
ToupTek|m|11.3x11.3|9|1.3||ATR533M
ToupTek|c|11.2x6.3|8.3|0.8||ATR585C
Omegon|c|23.5x15.7|26|1.3||Pro veTEC 571 C
Omegon|m|23.5x15.7|26|1.3||Pro veTEC 571 M
Omegon|c|11.3x11.3|9|1.3||Pro veTEC 533 C
SVBONY|c|11.3x11.3|9|1.3||SV605CC
SVBONY|m|11.3x11.3|9|1.3||SV605MC
SVBONY|c|19.1x13|11.7|1.5||SV405CC
SVBONY|c|11.2x6.3|8.3|0.8||SV705C
SVBONY|c|5.6x3.2|2.1|1||SV305
'''
# Smarte Teleskope: Marke | Modell | Sensor | MP | Rauschen | Brennweite | Blende
SMART = '''
ZWO|Seestar S50|5.6x3.2|2.1|0.8|250|5
ZWO|Seestar S30|5.6x3.2|2.1|0.8|150|5
ZWO|Seestar S30 Pro|11.2x6.3|8.3|0.8|160|5.3
DwarfLab|Dwarf 3|7.7x4.3|8.3|0.8|150|4.3
DwarfLab|Dwarf mini|5.6x3.2|2.1|0.8|150|5
DwarfLab|Dwarf II|5.6x3.2|8.3|1|100|4.2
Vaonis|Vespera Pro|7.1x7.1|12.6|0.8|250|5
Vaonis|Vespera II|11.2x6.3|8.3|0.8|250|5
Vaonis|Vespera|5.6x3.2|2.1|0.8|200|4
Vaonis|Stellina|7.4x5|6.4|1.5|400|5
Celestron|Origin|7.4x5|6.4|1.5|335|2.2
Celestron|Origin Mark II|7.7x4.3|8.3|0.8|335|2.2
'''
# Teleskope: Marke | r Linsen, n Newton, s mit Fangspiegel (SC, Maksutov, RC) | Name:Öffnung:Brennweite
TEL = '''
Allgemein|r|Refraktor 60/360:60:360, Refraktor 72/432:72:432, Refraktor 80/480:80:480, Refraktor 102/714:102:714, Refraktor 70/700:70:700, Refraktor 90/900:90:900
Allgemein|n|Newton 114/900:114:900, Newton 130/650:130:650, Newton 150/750:150:750, Newton 200/800:200:800, Newton 200/1000:200:1000, Newton 250/1200:250:1200, Dobson 200/1200:200:1200, Dobson 254/1250:254:1250, Dobson 305/1500:305:1500
Allgemein|s|Maksutov 90/1250:90:1250, Maksutov 127/1500:127:1500, RC 152/1370:152:1370, RC 203/1624:203:1624, RC 254/2000:254:2000, Schmidt-Cassegrain 203/2032:203:2032
Sky-Watcher|r|Evolux 62ED:62:400, Evolux 82ED:82:530, Evostar 72ED:72:420, Evostar 80ED:80:600, Evostar 100ED:100:900, Evostar 120ED:120:900, Evostar 150ED:150:1200, Esprit 80ED:80:400, Esprit 100ED:100:550, Esprit 120ED:120:840, Esprit 150ED:150:1050, Startravel 80:80:400, Startravel 102:102:500, Startravel 120:120:600, Startravel 150:150:750
Sky-Watcher|n|Quattro 150P:150:600, Quattro 200P:200:800, Quattro 250P:250:1000, Quattro 300P:300:1200, Explorer 130PDS:130:650, Explorer 150PDS:150:750, Explorer 200PDS:200:1000, Explorer 250PDS:254:1200, Heritage 130P:130:650, Heritage 150P:150:750, Skyliner 200P:200:1200, Skyliner 250PX:254:1200, Skyliner 300P:305:1500
Sky-Watcher|s|Skymax 90:90:1250, Skymax 102:102:1300, Skymax 127:127:1500, Skymax 150 Pro:150:1800, Skymax 180 Pro:180:2700
Celestron|s|C5:127:1250, C6 und NexStar 6SE:150:1500, C8 und NexStar 8SE:203:2032, C8 EdgeHD:203:2032, C9.25:235:2350, C9.25 EdgeHD:235:2350, C11:280:2800, C11 EdgeHD:280:2800, C14:356:3910, C14 EdgeHD:356:3910, RASA 8:203:400, RASA 11:279:620, NexStar 127SLT:127:1500
Celestron|n|NexStar 130SLT:130:650, AstroMaster 130EQ:130:650
William Optics|r|MiniCat 51:51:178, RedCat 51:51:250, RedCat 61:61:300, RedCat 71:71:350, UltraCat 76:76:366, UltraCat 108:108:518, Pleiades 68:68:260, Pleiades 111:111:528, ZenithStar 61:61:360, ZenithStar 73:73:430, ZenithStar 81:81:559, ZenithStar 103:103:710, GranTurismo 71:71:420, GranTurismo 81:81:478, Fluorostar 91:91:540, Fluorostar 120:120:780, Fluorostar 132:132:925
Askar|r|FMA135:30:135, FMA180 Pro:40:180, FMA230:50:230, ACL200:50:200, SQA55:55:264, SQA70:70:336, SQA85:85:408, SQA106:106:509, FRA300 Pro:60:300, FRA400:72:400, FRA500:90:500, FRA600:108:600, 65PHQ:65:416, 80PHQ:80:600, 107PHQ:107:749, 130PHQ:130:1000, 151PHQ:151:1057, 71F:71:490, 103APO:103:700, 120APO:120:840, 140APO:140:980, 185APO:185:1295
Takahashi|r|FS-60CB:60:355, FC-76DCU:76:570, FC-100DF:100:740, FSQ-85EDX:85:450, FSQ-106EDX4:106:530, TSA-120:120:900, TOA-130:130:1000, TOA-150:150:1100
Takahashi|n|Epsilon-130D:130:430, Epsilon-160ED:160:530, Epsilon-180ED:180:500
Takahashi|s|Mewlon-180C:180:2160, Mewlon-210:210:2415, Mewlon-250CRS:250:2500
Vixen|r|VSD90SS:90:495, ED80Sf:80:600, SD81S:81:625, SD103S:103:795, AX103S:103:825, SD115S:115:890
Vixen|n|R130Sf:130:650, R200SS:200:800
Vixen|s|VC200L:200:1800, VMC200L:200:1950
TS-Optics|r|Photoline 72:72:432, Photoline 80:80:480, Photoline 102:102:714, Photoline 115:115:800, Photoline 130:130:910
TS-Optics|n|ONTC 8 Zoll f/4:200:800, ONTC 10 Zoll f/4:250:1000
TS-Optics|s|RC 6 Zoll:152:1370, RC 8 Zoll:203:1624, RC 10 Zoll:254:2000, RC 12 Zoll:304:2432
Explore Scientific|r|ED80:80:480, ED102:102:714, ED127:127:952
Explore Scientific|n|MN-152:152:731
Bresser|n|Messier NT-130S:130:650, Messier NT-150S:150:750, Messier NT-203S:203:800, Messier NT-203:203:1000
Bresser|r|Messier AR-102xs:102:460, Messier AR-102:102:1000
Sharpstar|r|61EDPH II:61:335, 76EDPH:76:418, 94EDPH:94:517
Sharpstar|n|13028HNT:130:364, 15028HNT:150:420, 20032PNT:200:640
SVBONY|r|SV555:54:243, SV503 70ED:70:420, SV503 80ED:80:560, SV503 102ED:102:714, SV48P:90:500, SV550 80:80:480, SV550 122:122:854
SVBONY|s|MK105:105:1365
Meade|s|LX200 8 Zoll:203:2032, LX200 10 Zoll:254:2500, LX200 12 Zoll:305:3048
Stellarvue|r|SVX080T:80:480, SVX102T:102:714, SVX130T:130:910
Tele Vue|r|TV-60:60:360, TV-85:85:600, NP101is:101:540, NP127is:127:660
Astro-Tech|r|AT60ED:60:360, AT72EDII:72:430, AT80ED:80:560, AT115EDT:115:805, AT130EDT:130:910
Astro-Tech|s|AT6RC:152:1370, AT8RC:203:1625
PlaneWave|s|CDK14:356:2563, CDK17:432:2939, CDK20:508:3454, CDK24:610:3974
'''
MOUNT = {'Canon EF': 'EF', 'Canon EF-S': 'EF', 'Canon RF': 'RF', 'Canon EF-M': 'EFM', 'Nikon F': 'F', 'Nikon F AF': 'F', 'Nikon F AI': 'F', 'Nikon F AI-S': 'F', 'Nikon Z': 'Z', 'Sony E': 'E', 'Sony Alpha': 'A', 'Minolta AF': 'A', 'Fujifilm X': 'X', 'Fujifilm G': 'G', 'Leica L': 'L', 'Micro 4/3 System': 'M43', 'Pentax K': 'K', 'Pentax KA': 'K', 'Pentax KAF': 'K', 'Pentax KAF2': 'K', 'Pentax KAF3': 'K', 'Pentax KAF4': 'K', 'Samsung NX': 'NX'}
num = lambda x: ('%g' % x)
L = {}


def add(marke, name, a, b, n1, n2, nx, crop, fish, mounts, eigen):
    k = (marke, a, b, n1, n2, name.lower())
    if k in L:
        L[k][-1].update(mounts); return
    L[k] = [marke, name, a, b, n1, n2, nx, crop, fish, set(mounts)]


for z in OBJ.strip().split('\n'):
    marke, mo, c, l = z.split('|')
    for o in l.split(','):
        m = re.match(r'^(.*?)\s*([\d.]+)(?:-([\d.]+))?/([\d.]+)(?:-([\d.]+))?(=?)\s*(.*)$', o.strip())
        assert m, o
        v, a, b, n1, n2, fest, h = m.groups()
        a = float(a); b = float(b or a); n1 = float(n1); n2 = float(n2 or n1)
        name = ' '.join(x for x in (v, (num(a) + ('' if a == b else '-' + num(b)) + 'mm') if not fest else '', 'f/' + num(n1) + ('' if n1 == n2 else '-' + num(n2)) if not fest else '', h) if x)
        add(marke, name, a, b, n1, n2, n1 if fest or n1 >= 11 else (8 if '26mm f/8' in name else 0), 'c' if c else '', 'f' if re.search('fisheye', o, re.I) else '', mo.split(','), True)

EIGEN = {(k[0], k[1], k[2], k[3], m) for k, v in L.items() for m in v[-1]}
MARKE = {'Rokinon': 'Samyang', 'Walimex': 'Samyang', 'Bower': 'Samyang', 'Olympus': 'OM System', 'SMC': 'Pentax', 'Carl Zeiss': 'Zeiss', 'Venus': 'Laowa', '7Artisans': '7Artisans', 'Fujifilm': 'Fujifilm', 'Cosina': 'Voigtländer'}
CROP = re.compile(r'\bEF-S\b|\bEF-M\b|\bRF-S\b|\bDX\b|\bDC\b|\bDi[ -]?II\b(?!I)|III-A|\bDT\b|\bDA\b|\bXF|\bXC|\bCS\b|\bAPS-C\b|^E (?:PZ )?\d|Touit')


def en(e, t):
    x = e.findall(t)
    for y in x:
        if y.get('lang') == 'en': return y.text
    for y in x:
        if not y.get('lang'): return y.text
    return ''


def parse(n):
    n = n.replace('–', '-').replace(',', '.')
    f = re.search(r'(\d+(?:\.\d+)?)(?:\s*mm)?(?:\s*-\s*(\d+(?:\.\d+)?))?\s*mm', n)
    a = re.search(r'(?:[fF]\s?/?\s?|1:)(\d+(?:\.\d+)?)(?:\s*-\s*(?:[fF]/?)?(\d+(?:\.\d+)?))?', n)
    t = re.search(r'(?<![\d.])(\d\.\d+|\d)/(\d+)(?:-(\d+))?\b', n)
    if f and a: return float(f[1]), float(f[2] or f[1]), float(a[1]), float(a[2] or a[1])
    if t: return float(t[2]), float(t[3] or t[2]), float(t[1]), float(t[1])


roh = 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.xml'))):
    if os.path.basename(f).startswith('compact') or 'actioncam' in f: continue
    for l in ET.parse(f).getroot().findall('lens'):
        mk, mo = en(l, 'maker') or '', en(l, 'model') or ''
        ms = {MOUNT[x.text] for x in l.findall('mount') if x.text in MOUNT}
        if not ms or re.search(r'\+|converter|konverter|extender|adapter|\bTC\b|standard|[×x]\d|\d\.\d+[×x]|speedbooster|metabones', mo, re.I): continue
        p = parse(mo)
        if not p: continue
        a, b, n1, n2 = p
        if not (4 <= a <= 2500 and a <= b <= 2500 and 0.9 <= n1 <= 12 and n1 <= n2 <= 12): continue
        m = next((v for k, v in MARKE.items() if mk.startswith(k)), mk)
        if mk == 'Leica' and 'DG' in mo: m = 'Panasonic'
        ms = {x for x in ms if (m, a, b, n1, x) not in EIGEN}
        if not ms: continue
        name = re.sub(r'\s+', ' ', mo).strip()
        name = re.sub(r'^(?:%s)\s+' % '|'.join(re.escape(x) for x in {m, mk, 'Nikon', 'Canon', 'Sony', 'smc PENTAX-', 'Pentax'}), '', name, flags=re.I)
        name = re.sub(r'(\d)\s*-\s*(\d)', r'\1-\2', re.sub(r'\b[fF]/?\s?(?=\d)', 'f/', name.replace('–', '-')))
        ap = l.find('aperture'); nx = float(ap.get('max') or 0) if ap is not None else 0
        roh += 1
        add(m, name, a, b, n1, n2, nx if nx >= 11 else 0, 'c' if CROP.search(mo) or ms <= {'X', 'M43', 'EFM', 'NX'} else '', 'f' if (l.findtext('type') or '') not in ('', 'rectilinear') or 'fisheye' in mo.lower() else '', ms, False)

kz = []
for z in KAM.strip().split('\n'):
    marke, mo, s, r, l = z.split('|')
    for c in l.split(','):
        n, mp, iso = c.strip().split(':'); w, h = s.split('x'); kz.append('|'.join((marke, n, mo, w, h, mp, iso, r)))
for z in FEST.strip().split('\n'):
    marke, n, s, mp, iso, r, fo, bl, nx = z.split('|'); w, h = s.split('x'); fo = fo.split('-'); bl = bl.split('-')
    kz.append('|'.join((marke, n, 'fest', w, h, mp, iso, r, fo[0], fo[-1], bl[0], bl[-1], nx)))
for z in ASTRO.strip().split('\n'):
    marke, art, x, mp, r, gain, l = z.split('|'); w, h = x.split('x')
    for n in l.split(','): kz.append('|'.join((marke, n.strip(), 'T', w, h, mp, gain, r, art)))
for z in SMART.strip().split('\n'):
    marke, n, x, mp, r, fo, bl = z.split('|'); w, h = x.split('x'); kz.append('|'.join((marke, n, 'smart', w, h, mp, '', r, fo, fo, bl, bl, bl)))
tz = []
for z in TEL.strip().split('\n'):
    marke, art, l = z.split('|')
    for n in l.split(','):
        n, d, fo = n.strip().split(':'); tz.append('|'.join((marke, n, d, fo, art)))
rang = lambda v: (v[0].lower(), v[2], v[3], v[4], v[1])
lz = ['|'.join((v[0], v[1], num(v[2]), num(v[3]) if v[3] != v[2] else '', num(v[4]), num(v[5]) if v[5] != v[4] else '', num(v[6]) if v[6] else '', v[7] + v[8], ','.join(sorted(v[9])))) for v in sorted(L.values(), key=rang)]
assert not any('\\' in x or "'" in x for x in kz)
with open(os.path.join(ROOT, 'js/ausruestung.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Automatisch erzeugt mit tools/observatorium/ausruestung.py. Kameras: Herstellerangaben. Objektive: eigene Liste und Lensfun-Datenbank (lensfun.github.io), CC BY-SA 3.0. Diese Datei: CC BY-SA 3.0 */\n')
    f.write("window.KAMERAS='" + '\\n'.join(kz) + "';\n")
    f.write("window.TELESKOPE='" + '\\n'.join(tz) + "';\n")
    f.write("window.OBJEKTIVE='" + '\\n'.join(x.replace("'", '’').replace('\\', '') for x in lz) + "';\n")
print(len(tz), 'Teleskope');print(len(kz), 'Kameras,', len(lz), 'Objektive, davon', roh, 'Einträge aus Lensfun')
from collections import Counter
print(Counter(m for v in L.values() for m in v[9]))
