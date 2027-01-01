"""Baut aus allen Vorarbeiten die Dateien der App.
Aufruf: python bauen.py ARBEIT DARUMA  →  data/katalog.json, data/geschichten.json, data/daruma-grund.json
und ARBEIT/daruma-lesen-wortdatei.json.gz. Diese letzte enthält die Buchtexte und gehört nicht ins öffentliche Repo."""
import csv, glob, gzip, json, math, os, re, sys, datetime
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from worte import KANJI, hira, laden
import texte
HIER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMEN = {'グリムヴィルヘルム・カール': 'グリム兄弟', 'グリムヤーコプ・ルートヴィッヒ・カール': 'グリム兄弟', 'アンデルセンハンス・クリスチャン': 'ハンス・クリスチャン・アンデルセン'}
ohne = lambda s: re.sub(r'《[^》]*》', '', s)


class Tafel:
    """Wortliste einer Datei: jede Karte steht einmal darin, die Texte nennen nur ihre Nummer."""
    def __init__(self): self.l, self.nr = [], {}
    def __call__(self, k):
        en = int(k[3] not in ('', '-')); k = [k[0], k[1], k[2]] + ([en, k[4]] if len(k) > 4 else [1] if en else []); s = json.dumps(k, ensure_ascii=False)
        if s not in self.nr: self.nr[s] = len(self.l); self.l.append(k)
        return self.nr[s]


def aozora_index(A):
    aus = {}
    for f in glob.glob(f'{A}/src/idx/*.csv'):
        for x in csv.DictReader(open(f, encoding='utf-8-sig')):
            if x['作品著作権フラグ'] == 'なし': aus.setdefault(x['作品ID'].lstrip('0'), []).append(x)
    return aus


Z = None
def aozora(arg):
    global Z
    A, daruma, nr, xs = arg; Z = z = Z or laden(A, daruma); m = re.search(r'(cards/\d+/files/)([^/]+)\.zip', xs[0]['テキストファイルURL'])
    titel, _, abs_, nach = texte.aozora_lesen(f'{A}/src/aozora/{m[1]}{m[2]}/{m[2]}.txt'); a = []
    for x in abs_:
        if x is None: a.append(None); continue
        t, fest = x; rand = len(t) - len(t.lstrip('\u3000')); r = texte.absatz(z, t, fest)
        r['t'] = t; a.append(r)
    wer = []
    for x in xs:
        n = x['姓'] + x['名']; n = NAMEN.get(n, n); rolle = {'著者': '作', '翻訳者': '訳', '編者': '編'}.get(x['役割フラグ'], x['役割フラグ']); e = f'{rolle}：{n}'
        if e not in wer: wer.append(e)
    wer.sort(key=lambda e: e[0] != '作')
    n = len(re.sub(r'\s', '', ''.join(x['t'] for x in a if x)))
    return {'id': 'a' + nr, 'q': 'a', 'titel': xs[0]['作品名'].strip().replace('\u3000', ' '), 'such': xs[0]['作品名読み'], 'wer': wer, 'zeichen': n, 'n': max(1, round(n / 150)), 'karte': re.sub(r'^.*/cards/(.*)\.html$', r'\1', xs[0]['図書カードURL']), 'nach': nach, 'a': a}


def merkmale(saetze, kenn):
    """Was einen Text schwer macht: Satzlänge, Kanji-Anteil, Anteil seltener Wörter, Länge."""
    s = [re.sub(r'\s', '', x) for x in saetze]; s = [x for x in s if x]; t = ''.join(s); n = max(1, len(t))
    return [1, math.log(n / max(1, len(s))), len(KANJI.findall(t)) / n, kenn, math.log(n)]


if __name__ == '__main__':
    A, daruma = sys.argv[1:3]; z = laden(A, daruma); grund = json.load(open(f'{daruma}/data/woerter.json', encoding='utf-8'))['woerter']
    kennt = {(w['jp'], w['k']) for w in grund} | {(w['k'], w['k']) for w in grund}
    selten = lambda karten: sum((k[0], k[1]) not in kennt for k in karten) / max(1, len(karten))
    meta = {b['id']: b for b in json.load(open(f'{A}/tadoku_meta.json'))}; seiten = {b['id']: b for b in json.load(open(f'{A}/tadoku_worte.json'))} if os.path.exists(f'{A}/tadoku_worte.json') else {}
    # Tadoku: die Level kommen von tadoku.org. An ihnen lernt die Schätzung für die übrigen Texte.
    LEVEL = ['s', '0', '1', '2', '3', '4', '5']; X, Y, tadoku, oeff = [], [], {}, []; T = Tafel()
    for nr, m in meta.items():
        s = seiten.get(nr); titel = re.sub(r'^NEW\s+', '', m['titel']).strip()
        if not s: continue
        erz = [p for k, p in enumerate(s['seiten']) if k <= s['ende'] and not (s['vorn'] and k == 1)]; sa = [x for p in erz for x in p[0]]; ka = [w[0] for p in erz for w in p[1]]
        if len(sa) > 3: X.append(merkmale(sa, selten(ka))); Y.append(LEVEL.index(m['level']))
        tadoku[nr] = [[p[0], [[T(w[0])] + w[1:] for w in p[1]]] for p in s['seiten']]
        oeff.append({'id': nr, 'q': 't', 'l': m['level'], 'titel': ohne(titel), **({'lesung': titel} if '《' in titel else {}), 'such': hira(re.sub(r'[^《》]*《([^》]*)》', r'\1', titel)), 'wer': [ohne(w) for w in m['wer']], 'n': s['ende'] + 1 - (1 if s['vorn'] else 0), 'zahl': s['n'], 'ende': s['ende'], **({'vorn': 1} if s['vorn'] else {}), **({'rtl': 1} if s['rtl'] else {}), 'kb': math.ceil(os.path.getsize(f'{A}/tadoku/pdf/{nr}.pdf') / 1024), 'liz': m['lizenz'], 'u': f'umschlaege/{nr}.jpg'})
    if X:
        X, Y = np.array(X), np.array(Y); mi, st = X.mean(0), X.std(0); mi[0], st[0] = 0, 1; Xn = (X - mi) / st; reg = np.eye(5) * 2; reg[0, 0] = 0
        b = np.linalg.solve(Xn.T @ Xn + reg, Xn.T @ Y); h = np.einsum('ij,ji->i', Xn, np.linalg.solve(Xn.T @ Xn + reg, Xn.T)); v = Y - (Y - Xn @ b) / (1 - h); print('Levelschätzung an Tadoku, jedes Buch ohne sich selbst: mittlerer Fehler', round(float(np.abs(v - Y).mean()), 2), 'Level, höchstens eins daneben bei', round(100 * float((np.abs(v.round() - Y) <= 1).mean())), '%')
        schaetze = lambda m: float((np.array(m) - mi) / st @ b)
    else: schaetze = lambda m: 2.0
    # Bildergeschichten
    G = Tafel(); gesch = {}; lizenz = json.load(open(f'{HIER}/werkzeuge/geschichten_lizenzen.json'))
    for g in texte.geschichten(A, z):
        sa = [x for s in g['seiten'] for p in s['a'] for x in re.split(r'(?<=[。！？])', p['t'])]; ka = [w[2] for s in g['seiten'] for p in s['a'] for w in p['w']]; w = schaetze(merkmale(sa, selten(ka)))
        nr = g['id'][1:]; bilder = [f'bilder/{nr}/{s["b"]}' for s in g['seiten'] if s['b']]; u = f'bilder/{nr}/{g["bild"]}'; d = [u] + bilder
        gesch[g['id']] = [{'b': f'bilder/{nr}/{s["b"]}' if s['b'] else '', 'a': [{**p, 'w': [[a, e, G(k)] for a, e, k in p['w']]} for p in s['a']]} for s in g['seiten']]
        oeff.append({'id': g['id'], 'q': 'g', 'l': LEVEL[max(0, min(5, round(w)))], 'g': 1, 'titel': g['titel'], 'such': ''.join(hira(x.reading_form()) for x in z.t.tokenize(g['titel'])), 'wer': g['wer'], 'n': len(g['seiten']), 'kb': math.ceil(sum(os.path.getsize(f'{HIER}/{p}') for p in d) / 1024), 'liz': lizenz[nr], 'u': u, 'bilder': d, '_w': round(w, 2)})
    # Aozora
    idx = aozora_index(A); ids = [i for q in open(f'{HIER}/werkzeuge/aozora_auswahl.txt', encoding='utf-8') if q[0] != '#' for i in q.split()]
    with ProcessPoolExecutor(3) as ex: ao = list(ex.map(aozora, [(A, daruma, i, idx[i]) for i in ids], chunksize=5))
    for x in ao:
        sa = [s for p in x['a'] if p for s in re.split(r'(?<=[。！？])', p['t'])]; ka = [w[2] for p in x['a'] if p for w in p['w']]; w = schaetze(merkmale(sa, selten(ka))); x['_w'] = round(w, 2); x['g'] = 1
        for p in x['a']:
            if p: p['w'] = [[a, e, T(k)] for a, e, k in p['w']]
    grenze = sorted(x['_w'] for x in ao)[len(ao) // 2]                          # die leichtere Hälfte ist Level 4, die schwerere Level 5
    for x in ao: x['l'] = '4' if x['_w'] <= grenze else '5'
    import collections
    print('Bildergeschichten', collections.Counter(b['l'] for b in oeff if b['q'] == 'g'), sorted(b['_w'] for b in oeff if b['q'] == 'g')[::6]); print('Aozora Schätzwerte', sorted(x['_w'] for x in ao)[::12])
    for b in oeff + ao: b.pop('_w', None)
    roh = lambda p, d: (json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')), print(os.path.relpath(p, HIER), os.path.getsize(p) // 1024, 'KB'))
    os.makedirs(f'{HIER}/data', exist_ok=True); heute = datetime.date.today().strftime('%d.%m.%Y')
    roh(f'{HIER}/data/katalog.json', {'buecher': oeff}); roh(f'{HIER}/data/geschichten.json', {'woerter': G.l, 'geschichten': gesch}); roh(f'{HIER}/data/daruma-grund.json', [{'jp': w['jp'], 'k': w['k'], 'de': w['de']} for w in grund])
    wd = {'art': 'daruma-lesen-wortdatei', 'v': 1, 'stand': heute, 'woerter': T.l, 'tadoku': tadoku, 'texte': {nr: m['text'] for nr, m in meta.items() if m['text']}, 'aozora': ao}
    s = json.dumps(wd, ensure_ascii=False, separators=(',', ':')).encode(); open(f'{A}/daruma-lesen-wortdatei.json.gz', 'wb').write(gzip.compress(s, 9, mtime=0)); print('Wortdatei', len(s) // 1024, 'KB, gepackt', os.path.getsize(f'{A}/daruma-lesen-wortdatei.json.gz') // 1024, 'KB,', len(T.l), 'Wörter,', len(tadoku), 'Bücher,', len(ao), 'Texte')
