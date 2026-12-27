"""Берёт готовые поверхности из набора «Глухой Пади» (Poly Haven и ambientCG, CC0) и собирает data/photo.js (1024) и data/photo-s.js (512, телефон).
   python3 photo.py <папка data «Глухой Пади»> <куда>"""
import sys, json
SRC, OUT = sys.argv[1:3]; N = ['asphalt', 'plaster', 'brick', 'conc', 'pave', 'floor', 'grass', 'wood', 'metal', 'cloth']
small = None
for f, v in (('photo-s.js', 'PHOTOD'), ('photo.js', 'PHOTOB')):
    s = open(f'{SRC}/{f}').read(); o = json.loads(s[s.index('{'):s.rindex('}') + 1]); r = {k: {'c': o['c'][o['n'].index(k)], 'b': o['b'][o['n'].index(k)], 'm': o['m'][o['n'].index(k)]} for k in N}
    r['sky'] = o['sky']; t = 'window.PHOTOD=' + json.dumps(r, separators=(',', ':')) + ';'; open(f'{OUT}/{f}', 'w').write(t); print(f, len(t) >> 10, 'КБ', {k: (len(r[k]['c']) + len(r[k]['b'])) >> 10 for k in N})
