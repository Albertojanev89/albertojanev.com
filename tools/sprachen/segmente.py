# Zerlegt deutsche HTML-Einheiten in Sätze; Tags werden zu <1> … (gemeinsam für Liste und Wörterbuch)
import re
TAG = re.compile(r'<[^>]+>')
def tags(s):
    T = []
    def f(m): T.append(m[0]); return '<%d>' % len(T)
    return TAG.sub(f, s), T
def saetze(s):
    aus, a, tief = [], 0, 0
    for m in re.finditer(r'[.!?]\s+(?=[A-ZÄÖÜ„<])', s):
        v = s[a:m.start()]
        if re.search(r'(\d|ca|Std|Min|Mio|J|\bz|\bB)$', v): continue
        if len(re.findall(r'<\d+>', v)) % 2: continue
        aus.append(s[a:m.start() + 1]); a = m.end()
    aus.append(s[a:]); return aus
def lokal(s):   # Tag-Nummern je Satz ab 1
    n = {}
    def f(m): return '<%d>' % n.setdefault(m[1], len(n) + 1)
    return re.sub(r'<(\d+)>', f, s), list(n)
