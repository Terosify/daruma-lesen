"""Findet in den Tadoku-PDFs jedes Wort mit seiner Stelle auf der Seite. Die PDFs selbst bleiben unverändert.
Aufruf: python tadoku_worte.py ARBEIT DARUMA [Buchnummer …]  →  ARBEIT/tadoku_worte.json"""
import ctypes, glob, json, math, os, re, sys, unicodedata, warnings
from concurrent.futures import ProcessPoolExecutor
import pypdfium2 as pdfium, pypdfium2.raw as raw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from worte import KANJI, hira, ist_kana, laden
warnings.filterwarnings('ignore')
JA = re.compile(r'[ぁ-ゖァ-ヺー々一-龯]')
KANA = re.compile(r'[ぁ-ゖァ-ヺー]')
M = 2000                                                      # Stellen in Zweitausendsteln von Seitenbreite und -höhe


def zeichen(seite):
    """Alle Zeichen als [Zeichen, x0, y0, x1, y1, Größe], Ursprung oben links, in Punkten; dazu Breite und Höhe."""
    l, u, r, o = seite.get_cropbox(); tp = seite.get_textpage(); aus = []; ma = raw.FS_MATRIX()
    for i in range(tp.count_chars()):
        c = raw.FPDFText_GetUnicode(tp, i)
        if c < 33 or 0xD800 <= c < 0xE000 or c == 0xFFFE or raw.FPDFText_IsGenerated(tp, i) == 1: continue
        raw.FPDFText_GetMatrix(tp, i, ma); g = raw.FPDFText_GetFontSize(tp, i) * math.sqrt(abs(ma.a * ma.d - ma.b * ma.c))
        x0, y0, x1, y1 = tp.get_charbox(i, loose=True)
        if x1 <= x0 or y1 <= y0 or g <= 0: continue
        z = chr(c)
        if 0x2E80 <= c < 0x2FE0 or 0xF900 <= c < 0xFB00 or 0xFE30 <= c < 0xFE50: z = unicodedata.normalize('NFKC', z)[:1] or z    # Radikale und Hochformen
        aus.append([z, x0 - l, o - y1, x1 - l, o - y0, g])
    return aus, r - l, o - u


def zeilen_aus_zeichen(z):
    """Trennt Lesehilfen vom Text und fügt Zeichen zu Zeilen zusammen: [(senkrecht, Größe, [Zeichen …])], [Lesehilfen]."""
    mx = lambda c: (c[1] + c[3]) / 2; my = lambda c: (c[2] + c[4]) / 2
    gross = [c for c in z if JA.match(c[0])]; text, rubi = [], []
    for c in z:
        if KANA.match(c[0]) and any(b[5] >= 1.5 * c[5] and ((abs(mx(b) - mx(c)) < 1.3 * b[5] and .3 * b[5] < my(b) - my(c) < 1.5 * b[5]) or (abs(my(b) - my(c)) < 1.3 * b[5] and .3 * b[5] < mx(c) - mx(b) < 1.5 * b[5])) for b in gross): rubi.append(c)
        else: text.append(c)
    laeufe = []
    for c in text:
        if laeufe:
            la = laeufe[-1]; p = la[1][-1]; e = max(p[5], c[5]); dx, dy = mx(c) - mx(p), my(c) - my(p); ri = None
            if min(p[5], c[5]) / e > .7:
                if abs(dy) < .4 * e and 0 < dx < 2.2 * e: ri = False
                elif abs(dx) < .4 * e and 0 < dy < 2.2 * e: ri = True
            if ri is not None and la[0] in (None, ri): la[0] = ri; la[1].append(c); continue
        laeufe.append([None, [c]])
    senk = sum(len(l[1]) for l in laeufe if l[0]) > sum(len(l[1]) for l in laeufe if l[0] is False)
    for l in laeufe: l[0] = senk if l[0] is None else l[0]
    # Läufe derselben Zeile verbinden
    fertig = []
    for s in (False, True):
        q = sorted((l[1] for l in laeufe if l[0] == s), key=lambda l: (my(l[0]) if s else mx(l[0])))
        offen = []
        for l in q:
            e = l[0][5]; best = None
            for o in offen:
                p = o[-1]; quer = abs(mx(p) - mx(l[0])) if s else abs(my(p) - my(l[0])); vor = (my(l[0]) - my(p)) if s else (mx(l[0]) - mx(p))
                if quer < .4 * e and 0 < vor < 2.6 * e and .7 < p[5] / e < 1.43: best = o
            if best is not None: best.extend(l)
            else: offen.append(list(l))
        fertig += [(s, sorted(c[5] for c in l)[len(l) // 2], l) for l in offen]
    # Kleine Bildunterschriften: Lesehilfen sind dort nur wenig kleiner, liegen aber als Kana-Zeile dicht neben Kanji.
    def hilfe(l):
        if not all(KANA.match(c[0]) for c in l[2]): return False
        for b in fertig:
            if b is l or b[0] != l[0] or l[1] > .8 * b[1]: continue
            quer = (sum(mx(c) for c in l[2]) / len(l[2]) - sum(mx(c) for c in b[2]) / len(b[2])) if l[0] else (sum(my(c) for c in b[2]) / len(b[2]) - sum(my(c) for c in l[2]) / len(l[2]))
            if .3 * b[1] < quer < 1.5 * b[1] and any((abs(my(c) - my(l[2][0])) if l[0] else abs(mx(c) - mx(l[2][0]))) < 1.3 * b[1] for c in b[2]): return True
        return False
    weg = [l for l in fertig if hilfe(l)]
    return [l for l in fertig if l not in weg], rubi + [c for l in weg for c in l[2]]


def zeilen_aus_ocr(j, b, h):
    """Dasselbe aus der Texterkennung; die Zeichen werden gleichmäßig über die Zeile verteilt."""
    i = j['imginfo'] if 'imginfo' in j else {}; W, H = i.get('img_width'), i.get('img_height'); roh = []
    for c in j['contents'][0]:
        xs = [p[0] for p in c['boundingBox']]; ys = [p[1] for p in c['boundingBox']]; t = c['text'].strip()
        t = t.replace('!', '！').replace('?', '？').replace('~', '～').replace(' ', '')
        if not JA.search(t) or c['confidence'] < .45 or (len(t) == 1 and c['confidence'] < .8): continue
        x0, x1, y0, y1 = min(xs) * b / W, max(xs) * b / W, min(ys) * h / H, max(ys) * h / H
        s = c['isVertical'] == 'true' or (y1 - y0 > 1.6 * (x1 - x0) and len(t) > 1); roh.append([s, t, x0, y0, x1, y1, (x1 - x0) if s else (y1 - y0)])
    text, rubi = [], []
    def verteilt(r, g):
        s, t, x0, y0, x1, y1, _ = r; gew = [.55 if ord(c) < 0x250 else 1 for c in t]; su = sum(gew); aus = []; a = 0
        for c, w in zip(t, gew):
            e = a + w; aus.append([c, x0, y0 + (y1 - y0) * a / su, x1, y0 + (y1 - y0) * e / su, g] if s else [c, x0 + (x1 - x0) * a / su, y0, x0 + (x1 - x0) * e / su, y1, g]); a = e
        return aus
    for r in roh:
        def ueber(b):
            if b is r or b[0] != r[0] or r[6] > .75 * b[6] or not KANJI.search(b[1]): return False
            if r[0]: return -.3 * b[6] < r[2] - b[4] < .8 * b[6] and r[3] < b[5] and r[5] > b[3]
            return -.3 * b[6] < b[3] - r[5] < .8 * b[6] and r[2] < b[4] and r[4] > b[2]
        if re.fullmatch(r'[ぁ-ゖァ-ヺー・\s]+', r[1]) and any(ueber(b) for b in roh): rubi += verteilt(r, r[6]); continue
        g = ((r[5] - r[3]) if r[0] else (r[4] - r[2])) / sum(.55 if ord(c) < 0x250 else 1 for c in r[1]); text.append((r[0], max(g, r[6] * .7), verteilt(r, max(g, r[6] * .7))))
    return text, rubi


def bloecke(zeilen):
    """Zeilen, die zusammengehören, als fortlaufender Text: [(Text, [Zeichen oder None je Textstelle], senkrecht)]."""
    aus = []
    for s in (False, True):
        z = sorted((l for l in zeilen if l[0] == s), key=lambda l: (-l[2][0][3] if s else l[2][0][2])); gr = []
        v = (lambda l: (min(c[2] for c in l[2]), max(c[4] for c in l[2]))) if s else (lambda l: (min(c[1] for c in l[2]), max(c[3] for c in l[2])))
        q = (lambda l: -sum(c[1] + c[3] for c in l[2]) / 2 / len(l[2])) if s else (lambda l: sum(c[2] + c[4] for c in l[2]) / 2 / len(l[2]))
        for l in z:
            da = None
            for g in gr:
                p = g[-1]; a, e = v(l); c, d = v(p); ab = q(l) - q(p)
                if .5 * l[1] < ab < 3 * l[1] and .8 < l[1] / p[1] < 1.25 and a < d and e > c: da = g
            if da is not None: da.append(l)
            else: gr.append([l])
        for g in gr:
            rand = max(v(l)[1] for l in g); t, w = '', []
            for i, l in enumerate(g):
                t += ''.join(c[0] for c in l[2]); w += l[2]
                if i + 1 < len(g) and (v(l)[1] < rand - 1.6 * l[1] or t[-1] in '。！？!?」』'): t += '\n'; w.append(None)
            aus.append((t, w, s))
    return aus


def rubi_zuordnen(block, rubi):
    t, w, s = block; aus = {}
    for r in rubi:
        rx, ry = (r[1] + r[3]) / 2, (r[2] + r[4]) / 2; best, wert = None, 1e9
        for i, c in enumerate(w):
            if c is None or not KANJI.match(c[0]): continue
            cx, cy, g = (c[1] + c[3]) / 2, (c[2] + c[4]) / 2, c[5]; quer, laengs = (rx - cx, abs(ry - cy)) if s else (cy - ry, abs(rx - cx))
            if .2 * g < quer < 1.6 * g and laengs < 1.5 * g and laengs + .3 * quer < wert: best, wert = i, laengs + .3 * quer
        if best is not None: aus.setdefault(best, []).append(((ry if s else rx), hira(r[0])))
    return {i: ''.join(c for _, c in sorted(l)) for i, l in aus.items()}


Z = None


def buch(arg):
    global Z
    nr, A, daruma = arg; Z = z = Z or laden(A, daruma); d = pdfium.PdfDocument(f'{A}/tadoku/pdf/{nr}.pdf'); seiten, texte, senk, waag, art = [], [], 0, 0, []
    for k in range(len(d)):
        s = d[k]; b, h = s.get_size(); ocr = glob.glob(f'{A}/ocr_aus/*/{nr}_{k:03d}.json')
        if ocr: zl, ru = zeilen_aus_ocr(json.load(open(ocr[0])), b, h); art.append('o')
        else:
            ch, b, h = zeichen(s); zl, ru = zeilen_aus_zeichen([c for c in ch if c[0] != '\u3000']); art.append('t')
        saetze, woerter = [], []
        bl = [x for x in bloecke(zl) if JA.search(x[0])]; texte.append('\n'.join(x[0] for x in bl))
        for x in bl:
            t, w, sk = x
            if sk: senk += len(t)
            else: waag += len(t)
            rz = rubi_zuordnen(x, ru)
            grenzen = [0] + [m.end() for m in re.finditer(r'[。！？!?]+[」』）]*|\n+', t)] + [len(t)]
            for a, e in zip(grenzen, grenzen[1:]):
                if not JA.search(t[a:e]): continue
                for von, bis, karte, _ in z(t[a:e], {i - a: r for i, r in rz.items() if a <= i < e}):
                    k_ = []                                     # je Zeile ein Kasten
                    for c in w[a + von:a + bis]:
                        if c is None: continue
                        p = k_[-1] if k_ else None; neu = p is None or (abs((c[1] + c[3]) - (p[0] + p[2])) > c[5] * 1.2 if sk else abs((c[2] + c[4]) - (p[1] + p[3])) > c[5] * 1.2)
                        if neu: k_.append([c[1], c[2], c[3], c[4]])
                        else: k_[-1] = [min(p[0], c[1]), min(p[1], c[2]), max(p[2], c[3]), max(p[3], c[4])]
                    woerter.append([karte, len(saetze)] + [round(max(0, min(1, v / g)) * M) for q in k_ for v, g in zip([q[0], q[1], q[2] - q[0], q[3] - q[1]], [b, h, b, h])])
                saetze.append(t[a:e].strip()[:140])
        seiten.append([saetze, woerter])
    ende = len(d) - 1
    for k in range(len(d) - 1, max(1, len(d) - 7), -1):
        if re.search(r'発\s*行|監\s*修|制\s*作|印刷|多言語多読|協\s*力\s*[:：]', texte[k]): ende = k - 1
    while ende > 2 and not JA.search(texte[ende]) and ende >= len(d) - 3 and re.search('.', ''): ende -= 1
    vorn = 1 if len(texte) > 1 and re.search(r'読む前に|黄金|ルール|やさしい\s*本|Before', texte[1]) else 0
    return {'id': nr, 'n': len(d), 'vorn': vorn, 'ende': ende, 'rtl': senk > waag, 'art': ''.join(art), 'seiten': seiten, 'masse': [round(x) for x in d[2].get_size()], 'dreh': sum(d[k].get_rotation() != 0 for k in range(len(d)))}


if __name__ == '__main__':
    A, daruma = sys.argv[1:3]; laden(A, daruma); nrn = sys.argv[3:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(f'{A}/tadoku/pdf/*.pdf'))]
    with ProcessPoolExecutor(3) as ex: r = list(ex.map(buch, [(n, A, daruma) for n in nrn], chunksize=4))
    json.dump(r, open(f'{A}/tadoku_worte.json', 'w'), ensure_ascii=False); print(len(r), 'Bücher', sum(len(s[1]) for b in r for s in b['seiten']), 'Wörter')
