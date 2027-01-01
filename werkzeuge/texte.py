"""Bereitet reine Texte auf: die Bildergeschichten und die Auswahl aus Aozora Bunko.
Ein Absatz ist {t: Text, r: [[Stelle, Länge, Lesung]], w: [[von, bis, Karte]]}."""
import csv, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from worte import KANJI, hira, ist_kana, laden
from sudachipy import tokenizer

def lesehilfen(z, text, fest):
    """Lesungen über allen Kanji. `fest` = Lesungen aus dem Original, sie gehen vor."""
    r = [[a, n, l] for a, n, l in fest]; belegt = {i for a, n, _ in fest for i in range(a, a + n)}
    for x in z.t.tokenize(text, tokenizer.Tokenizer.SplitMode.C):
        s, a = x.surface(), x.begin(); l = hira(x.reading_form())
        if not KANJI.search(s) or not ist_kana(l) or any(a + i in belegt for i in range(len(s))): continue
        teile = re.findall(r'[一-龯々〆ヶ]+|[^一-龯々〆ヶ]+', s); muster = ''.join('(.+?)' if KANJI.match(t) else re.escape(hira(t)) for t in teile)
        m = re.fullmatch(muster, l)
        if not m:
            if all(KANJI.match(c) for c in s): r.append([a, len(s), l])
            continue
        p = a; g = iter(m.groups())
        for t in teile:
            if KANJI.match(t): r.append([p, len(t), next(g)])
            p += len(t)
    return sorted(r)


def absatz(z, text, fest=()):
    text = text.strip('\n'); rubi = {}
    for a, n, l in fest: rubi[a] = l; rubi.update({a + i: '' for i in range(1, n)})
    return {'t': text, 'r': lesehilfen(z, text, fest), 'w': [[a, b, k] for a, b, k, _ in z(text, rubi)]}


def geschichten(A, z):
    aus = []
    for f in sorted(glob.glob(f'{A}/src/gasp/ja/0*.md')):
        nr = os.path.basename(f)[:4]; t = open(f, encoding='utf-8').read(); teile = re.split(r'(?m)^##\s*$', t)
        titel = re.sub(r'^#\s*', '', teile[0].strip().split('\n')[0]).strip(); info = dict(re.findall(r'(?m)^\* (\w+): (.*)$', teile[-1]))
        liz = 'by-nc/3.0' if 'NC' in info['License'] else 'by/3.0'; bilder = sorted(os.path.basename(b) for b in glob.glob(f'{A}/src/bilder/{nr}/*.jpg'))
        # 01 ist der Umschlag; danach gehört zu jeder Textseite ein Bild.
        seiten = [{'b': bilder[i + 1] if i + 1 < len(bilder) else None, 'a': [absatz(z, re.sub(r'\s*\n\s*', '', p)) for p in re.split(r'\n\s*\n', s.strip()) if p.strip()]} for i, s in enumerate(teile[1:-1])]
        aus.append({'id': 'g' + nr, 'titel': titel, 'seiten': seiten, 'bild': bilder[0] if bilder else None, 'bilder': len(bilder), 'lizenz': liz, 'wer': [f"Text: {info['Text']}", f"Bilder: {info['Illustration']}", f"Übersetzung: {info['Translation']}"]})
    return aus


GAIJI = re.compile(r'※［＃[^］]*］')
def aozora_lesen(pfad):
    """(Titel, Verfasser, Absätze [(Text, Lesungen)], Nachweis) oder None, wenn der Text Sonderzeichen oder Bilder braucht."""
    t = open(pfad, encoding='cp932', errors='replace').read().replace('\r\n', '\n')
    teile = re.split(r'(?m)^-{20,}$', t)
    if len(teile) < 3: kopf, rest = t.split('\n\n', 1) if '\n\n' in t else (t, '')
    else: kopf, rest = teile[0], '\n'.join(teile[2:])
    if '\n底本' not in rest: return None
    rest, nach = rest.split('\n底本', 1)
    if GAIJI.search(rest) or '挿絵' in rest or '〔' in rest or '�' in rest or '図、横' in rest: return None
    rest = re.sub(r'［＃[^］]*］', '', rest); aus = []
    for z in rest.split('\n'):
        z = z.rstrip()
        if not z.strip('\u3000 '): aus.append(None); continue
        text, fest, i, strich = '', [], 0, None
        while i < len(z):
            c = z[i]
            if c == '｜': strich = len(text); i += 1; continue
            if c == '《':
                e = z.index('》', i) if '》' in z[i:] else len(z); l = z[i + 1:e]
                a = strich if strich is not None else len(text)
                if strich is None:
                    while a and KANJI.match(text[a - 1]): a -= 1
                if a < len(text): fest.append((a, len(text) - a, hira(l)))
                strich = None; i = e + 1; continue
            text += c; i += 1
        aus.append((text, fest))
    while aus and aus[0] is None: aus.pop(0)
    while aus and aus[-1] is None: aus.pop()
    k = [x for x in kopf.split('\n') if x.strip()]
    return k[0].strip(), k[-1].strip(), aus, '底本' + nach.strip()
