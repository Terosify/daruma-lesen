"""Liest Titel, Level, Mitwirkende und Lizenz aus den gespeicherten Buchseiten von tadoku.org.
Aufruf: python tadoku_meta.py ARBEIT  (ARBEIT/web/free.html, ARBEIT/tadoku/html/*.html, ARBEIT/tadoku/pdfs.txt)"""
import html, json, os, re, sys
A = sys.argv[1]
frei = open(f'{A}/web/free.html', encoding='utf-8').read()
level = {}
for m in re.finditer(r'data-order-level="([^"]*)"', frei):
    b = re.search(r'/japanese/book/(\d+)/', frei[m.end():m.end() + 600]); level[b[1]] = m[1].replace('l-start', 's').replace('l', '')
pdf = dict(z.split() for z in open(f'{A}/tadoku/pdfs.txt'))
ruby = lambda s: re.sub(r'<ruby>(.*?)<rt>(.*?)</rt></ruby>', r'\1《\2》', re.sub(r'(?s)<!--.*?-->', '', s))
glatt = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', ruby(s)))).strip()
ohne = lambda s: re.sub(r'《[^》]*》', '', s)
def lesung(s): return re.sub(r'[^\s《》ぁ-ゖァ-ヺー]+《([^》]*)》', r'\1', s)
aus = []
for i, l in level.items():
    t = open(f'{A}/tadoku/html/{i}.html', encoding='utf-8').read()
    f = lambda k: (re.search(rf'(?s)class\s*=\s*"{k}">(.*?)</div>', t) or [0, ''])[1]
    titel = glatt(f('bd-title')); wer = [ohne(glatt(x)) for x in re.findall(r'(?s)<li>(.*?)</li>', f('bd-author'))]
    en = glatt((re.search(r'(?s)class="bd-title-en">(.*?)</span>', t) or [0, ''])[1]); notiz = f('bd-note') or t[t.find('bd-note'):t.find('bd-note') + 3000]
    liz = re.findall(r'creativecommons.org/licenses/([a-z-]+/[\d.]+)', t)
    bild = re.search(r'src\s*=\s*"([^"]+uploads/[^"]+\.(?:jpg|png|jpeg))"\s*alt', t)
    aus.append({'id': i, 'level': l, 'titel': titel, 'wer': wer, 'text': glatt(f('bd-desc-jp')), 'en': en, 'lizenz': liz[0] if liz else '', 'lizenzen': sorted(set(liz)), 'bild': bild and bild[1], 'pdf': pdf.get(i)})
json.dump(aus, open(f'{A}/tadoku_meta.json', 'w'), ensure_ascii=False, indent=0)
if __name__ == '__main__':
    import collections
    print(len(aus), collections.Counter(tuple(a['lizenzen']) for a in aus), 'ohne Bild', sum(not a['bild'] for a in aus), 'ohne PDF', [a['id'] for a in aus if not a['pdf']])
    for a in aus[:3] + aus[60:63]: print({k: v for k, v in a.items() if k != 'lizenzen'})
    print([a['id'] for a in aus if a['pdf'] and not re.search(r'/f\d+[a-z]?\d*e[-_]', a['pdf'])])
    versteckt = [a['id'] for a in aus if re.search(r'ignore (all|previous)|system prompt|as an ai|language model', open(f"{A}/tadoku/html/{a['id']}.html", encoding='utf-8').read(), re.I)]
    print('Verdächtiger Text:', versteckt)
