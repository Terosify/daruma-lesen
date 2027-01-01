"""Zerlegt japanischen Text in antippbare Wörter und findet dazu Grundform, Lesung und deutsche Bedeutung.
Braucht sudachipy, sudachidict_core und jmdict-ger-*.json von jmdict-simplified (CC BY-SA 4.0, EDRDG)."""
import json, re, unicodedata
from sudachipy import dictionary, tokenizer

KANJI = re.compile(r'[一-龯々〆ヶ]')
hira = lambda s: re.sub(r'[ァ-ヶ]', lambda m: chr(ord(m[0]) - 96), s)
ist_kana = lambda s: bool(re.fullmatch(r'[ぁ-ゖァ-ヺー・]+', s))
ist_kata = lambda s: bool(re.fullmatch(r'[ァ-ヺー・]+', s))

# Diese kleinen Wörter sind nicht antippbar, sonst trifft man sie ständig aus Versehen.
STUMM = set('は が を に へ で と も の か ね よ な や ぞ わ さ し ば て だ た です ます でした ました じゃ では には とは でも ても って んです のです んだ のだ だった でしょう だろう ん う ない'.split())
HILFSVERB = set('いる 居る ある 有る しまう 仕舞う 来る くる 行く いく 見る みる 置く おく 貰う もらう 呉れる くれる 上げる あげる 下さる くださる 欲しい ほしい 頂く いただく 始める 続ける 過ぎる すぎる 終わる 出す'.split())
ANREDE = ('さん', 'ちゃん', 'くん', '君', '様', 'さま', 'たち', '達', 'ら')
ZAEHLER = {'年': 'ねん', '月': 'がつ', '日': 'にち', '時': 'じ', '分': 'ふん', '人': 'にん', '匹': 'ひき', '本': 'ほん', '歳': 'さい'}
KEINE = set('今日は 本の 四六 てて 日の 年の 羽の 木の'.split())
GRUND = set('いる ある する なる くる いう みる いく できる やる くれる もらう おく しまう よい いい ない'.split())
VERB = ('v1', 'v5', 'vk', 'vs-i', 'vs-s', 'vz', 'v2', 'v4', 'vn', 'vr')


class Woerterbuch:
    def __init__(self, deutsch, englisch, daruma=None, zusatz=None):
        """`zusatz`: {'Schreibung/Lesung': 'Bedeutung; Bedeutung'}, von Hand geprüft, geht vor."""
        self.nach = {}; self.zusatz = zusatz or {}
        de = json.load(open(deutsch, encoding='utf-8'))['words']; da = {w['id'] for w in de}
        en = json.load(open(englisch, encoding='utf-8'))['words']; arten = {w['id']: [(s['partOfSpeech'], s['misc']) for s in w['sense']] for w in en}
        for w in de + [w for w in en if w['id'] not in da]:
            sinne = []; fremd = w['id'] not in da
            for s in w['sense']:
                g = [x['text'].strip() for x in s['gloss'] if x['text'].strip()]
                if g: sinne.append((g, s['partOfSpeech'], s['misc']))
            # Die deutsche Ausgabe kennt „meist in Kana“ und Wortarten nur lückenhaft; die englische ist vollständig.
            if sinne and w['id'] in arten: a = arten[w['id']]; sinne = [(g, ps or a[0][0], list(set(m) | (set(a[0][1]) if i == 0 else set()))) for i, (g, ps, m) in enumerate(sinne)]
            if not sinne: continue
            e = {'id': w['id'], 'kj': [k['text'] for k in w['kanji'] if not {'sK', 'iK', 'oK', 'rK'} & set(k['tags'])], 'kn': [k['text'] for k in w['kana'] if not {'sk', 'ik', 'ok'} & set(k['tags'])],
                 'sel': [k['text'] for k in w['kanji'] if {'sK', 'iK', 'oK', 'rK'} & set(k['tags'])],
                 'oft': any(k['common'] for k in w['kanji'] + w['kana']), 'kjoft': any(k['common'] for k in w['kanji']), 'sinne': sinne, 'pos': {p for _, ps, _ in sinne for p in ps}, 'uk': 'uk' in sinne[0][2] or not w['kanji'], 'en': fremd}
            e['pos'] |= {p for ps, _ in arten.get(w['id'], []) for p in ps}
            if not e['kn']: e['kn'] = [w['kana'][0]['text']]
            for s in dict.fromkeys(e['kj'] + e['sel'] + e['kn'] + [hira(k) for k in e['kn']]): self.nach.setdefault(s, []).append(e)
        self.daruma = {}
        for w in daruma or []:
            self.daruma[(w['jp'], w['k'])] = w

    def finde(self, schreibung, art='', laut='', norm=''):
        """Bester Eintrag zur Grundform. `laut` ist die Lesung, wie sie im Text steht (Hiragana)."""
        l = self.nach.get(schreibung) or []
        if not l: return None
        kana = ist_kana(schreibung)
        def wert(e):
            n = 0.0
            v = any(p.startswith(VERB) for p in e['pos']); a = any(p.startswith('adj-i') for p in e['pos'])
            if art == '動詞': n += 3 if v else -4
            elif art in ('形容詞',): n += 3 if a else -4
            elif art in ('名詞', '代名詞', '形状詞'): n += (-2 if v and not {'n', 'vs', 'pn', 'adj-na', 'adj-no', 'n-t', 'n-adv', 'ctr', 'n-suf'} & e['pos'] else 1)
            elif art == '副詞' and any(p.startswith('adv') for p in e['pos']): n += 2
            elif art == '代名詞' and 'pn' in e['pos']: n += 3
            elif art == '感動詞' and ('int' in e['pos'] or 'exp' in e['pos']): n += 2
            elif art == '接続詞' and 'conj' in e['pos']: n += 2
            elif art == '助詞': n += 3 if {'prt', 'conj'} & e['pos'] else -6
            elif art == '接尾辞': n += 3 if {'suf', 'n-suf', 'ctr', 'aux-v', 'aux-adj'} & e['pos'] else -2
            if laut:
                b = max((gemein(laut, hira(k)) / max(1, len(hira(k))) + (0.6 if hira(k) == laut else 0) for k in e['kn']), default=0); n += 4 * b
            if norm and norm != schreibung and norm in e['kj']: n += 3
            if kana: n += 2.5 if e['uk'] else 0
            elif schreibung in e['kj'][:1]: n += 0.5
            n += 1.5 if e['oft'] else 0
            n -= 1.5 if e['en'] else 0
            if any((k, hira(r)) in self.daruma for k in (e['kj'] or e['kn']) for r in e['kn']): n += 2.5
            return n
        b = max(l, key=wert); self.rang = sorted(((wert(e), i, e) for i, e in enumerate(l) if e is not b), reverse=True); self.bester = wert(b)
        return None if art == '助詞' and not {'prt', 'conj', 'exp'} & b['pos'] else b

    def pruefen(self, k):
        """Wendet die Tabelle von Hand geprüfter Bedeutungen an."""
        z = self.zusatz.get(f'{k[0]}/{k[1]}') or (k[3] == '-' and self.zusatz.get(f'{k[0]}/{hira(k[0])}'))
        if not z: return k
        if z == '-': return None
        jp, kn = k[:2]
        if z.startswith('>'): ziel, z = z[1:].split('=', 1); jp, kn = ziel.split('/')
        neu = z.split('; '); rest = [[g for g in s if g not in neu] for s in k[2]] if k[3] == '' and not z.startswith('Name') and (jp, kn) == tuple(k[:2]) else []
        # Passt die alte erste Bedeutung gar nicht zur geprüften, war sie der Fehlgriff.
        woerter = lambda t: set(re.findall(r'\w{3,}', t.lower()))
        if rest and rest[0] and k[2][0][0] == rest[0][0] and not woerter(rest[0][0]) & woerter(z): rest[0] = rest[0][1:]
        if rest: neu = (neu + rest[0])[:5]; rest = rest[1:]
        return (jp, kn or k[1], [neu] + [r for r in rest if r], '') + tuple(k[4:])

    def andere(self, laut):
        """Gleich klingende Wörter zum zuletzt gefundenen, falls es im Text nur in Kana steht: くわ kann 桑 oder 鍬 sein."""
        aus = []; oft = [r for r in self.rang if r[2]['kjoft'] and r[0] >= self.bester - 4.5]
        for w, _, e in oft or [r for r in self.rang if r[2]['kj'] and r[0] >= self.bester - 4][:2]:
            if len(aus) == 3: break
            k = self.karte(e, e['kj'][0], laut)
            if k[2] and not e['en']: aus.append([k[0], k[1], k[2][:2]])
        return aus

    def karte(self, e, schreibung, laut=''):
        """(Schreibung, Lesung, [[Bedeutungen] je Sinn]) für Anzeige und Karteikarte."""
        kn = sorted(e['kn'], key=lambda k: -(gemein(laut, hira(k)) if laut else 0))
        if ist_kana(schreibung): jp = schreibung if e['uk'] or not e['kj'] else (e['kj'][0] if e['kjoft'] else schreibung)
        else: jp = schreibung
        k = hira(kn[0]); sinne = [[kurz(g) for g in sorted(s[0][:6], key=lambda g: len(g) > 44)[:4]] for s in e['sinne'][:3]]
        for kj in [jp] + e['kj'] + e['kn']:
            d = self.daruma.get((kj, k))
            if d and not (ist_kana(kj) and e['kj'] and not e['uk'] and not {t.strip().lower() for t in d['de'].split(',')} & {g.lower() for s in e['sinne'] for g in s[0]}):
                if e['en']: return jp, k, [[d['de']]], ''
                if sinne and d['de'] not in sinne[0]: sinne[0] = [d['de']] + sinne[0][:3]
                elif sinne: sinne[0] = [d['de']] + [x for x in sinne[0] if x != d['de']]
                break
        return jp, k, [list(dict.fromkeys(x for x in s if x)) for s in sinne], e['id'] if e['en'] and sinne and sinne[0][:1] == [kurz(sorted(e['sinne'][0][0][:6], key=lambda g: len(g) > 44)[0])] else ''


def kurz(g):
    g = re.sub(r'\s+', ' ', g).strip(' .;'); g = re.sub(r'^(.{2,45}?) \(.{18,}\)$', r'\1', g); g = re.sub(r'^(\([^)]*\))(?=\w)', r'\1 ', g)
    return g if len(g) <= 70 else g[:67].rsplit(' ', 1)[0] + ' …'


def gemein(a, b):
    n = 0
    for x, y in zip(a, b):
        if x != y: break
        n += 1
    return n


class Zerleger:
    def __init__(self, buch):
        self.b = buch; self.t = dictionary.Dictionary().tokenizer() if hasattr(dictionary.Dictionary, 'tokenizer') else dictionary.Dictionary().create()

    def __call__(self, text, rubi=None):
        """Liste (von, bis, Karte oder None, Art). `rubi`: {Zeichenstelle: Lesung} aus dem Buch selbst."""
        m = [x for x in self.t.tokenize(text, tokenizer.Tokenizer.SplitMode.C)]
        aus, i = [], 0
        while i < len(m):
            x = m[i]; art = x.part_of_speech(); von, bis = x.begin(), x.end()
            if art[0] in ('補助記号', '空白', '記号') or not re.search(r'[ぁ-ゖァ-ヺ一-龯々]', x.surface()): i += 1; continue
            j, e, grund, laut = self.lang(m, i, text); vorher = i
            if e is None and art[0] == '接頭辞' and x.surface() in ('お', 'ご', '御') and i + 1 < len(m) and m[i + 1].part_of_speech()[0] in ('名詞', '形状詞', '形容詞', '動詞'):
                i += 1; x = m[i]; art = x.part_of_speech(); j, e, grund, laut = self.lang(m, i, text)
            einzeln = e is None
            if e is None:
                grund = x.dictionary_form(); laut = self.lesung(x, rubi); e = self.b.finde(grund, art[0], laut, x.normalized_form())
                if e is None and x.normalized_form() != grund: e = self.b.finde(x.normalized_form(), art[0], laut); grund = x.normalized_form() if e and not ist_kana(x.surface()) else grund
                j = i + 1
                if x.surface() in ZAEHLER and von and re.match(r'[0-9０-９一二三四五六七八九十百千何]', text[von - 1]):
                    laut = ZAEHLER[x.surface()]; e = next((q for q in self.b.nach.get(x.surface(), []) if laut in [hira(r) for r in q['kn']]), e)
            bis = m[j - 1].end()
            if m[j - 1].part_of_speech()[0] in ('動詞', '形容詞') or (art[0] == '動詞'):
                while j < len(m) and self.haengt_an(m, j): bis = m[j].end(); j += 1
            elif j < len(m) and m[j].dictionary_form() in ('する', '為る') and e and {'vs', 'vs-i'} & e['pos'] and art[0] == '名詞':      # 勉強 + する
                bis = m[j].end(); j += 1
                while j < len(m) and self.haengt_an(m, j): bis = m[j].end(); j += 1
            while j < len(m) and art[0] in ('名詞', '代名詞') and m[j].part_of_speech()[0] == '接尾辞' and m[j].surface() in ANREDE: bis = m[j].end(); j += 1
            s = text[von:bis]
            if s in STUMM or x.surface() in STUMM and j == i + 1 or (art[0] == '助詞' and len(s) < 2) or (art[0] == '助動詞' and len(s) < 3): i = j; continue
            if art[0] == '接尾辞' and len(s) == 1 and ist_kana(s): i = j; continue
            if art[1] == '数詞' and j == i + 1 and not (e and 'num' in e['pos']): i = j; continue
            if e:
                k = self.b.karte(e, grund, laut)
                if einzeln and ist_kana(grund) and len(grund) > 1 and grund not in GRUND and art[0] in ('名詞', '動詞', '形容詞') and self.b.finde(grund, art[0], laut, x.normalized_form()) is e:
                    a = [q for q in self.b.andere(laut) if q[0] != k[0]]; k = k + (a,) if a else k
            elif art[1] == '固有名詞': k = (x.surface(), hira(x.reading_form()), [['Name']], '')
            elif art[1] == '数詞': k = None
            else: k = (grund, hira(x.reading_form()) if grund == x.surface() else '', [], '-')
            k = k and self.b.pruefen(k)
            if k: aus.append((von, bis, k, art[0]))
            i = j
        return aus

    def lesung(self, x, rubi):
        r = hira(x.reading_form())
        if not rubi: return r
        teil, n, ok = '', x.begin(), False
        for c in x.surface():
            if n in rubi: teil += rubi[n]; ok = True
            elif not KANJI.match(c): teil += hira(c)
            n += 1
        return teil if ok and teil else r

    def haengt_an(self, m, j):
        x, v = m[j], m[j - 1]; p = x.part_of_speech()
        if p[0] == '助動詞': return x.surface() not in ('です', 'でしょう', 'だろう', 'でした', 'なら', 'らしい', 'だ', 'だっ', 'な') or False
        if p[0] == '助詞' and p[1] == '接続助詞': return x.surface() in ('て', 'で', 'ば', 'ちゃ', 'じゃ', 'たり', 'だり', 'ながら')
        if p[0] in ('動詞', '形容詞') and v.surface() in ('て', 'で') and v.part_of_speech()[1] == '接続助詞': return x.normalized_form() in HILFSVERB or x.dictionary_form() in HILFSVERB
        if p[0] == '動詞' and x.dictionary_form() in ('すぎる', '過ぎる') and v.part_of_speech()[0] in ('動詞', '形容詞'): return True
        if p[0] == '接尾辞' and p[1] in ('動詞的', '形容詞的'): return True
        return False

    def lang(self, m, i, text):
        """Längste Wortgruppe, die als Ganzes im Wörterbuch steht, etwa 女の子 oder 一緒に."""
        for n in range(min(5, len(m) - i), 1, -1):
            g = m[i:i + n]; a = [x.part_of_speech() for x in g]
            if any(p[0] in ('補助記号', '空白') for p in a) or a[0][0] in ('助詞', '助動詞') : continue
            vorn = text[g[0].begin():g[-1].begin()]; s = vorn + g[-1].surface(); d = vorn + g[-1].dictionary_form()
            if a[-1][0] in ('助動詞',) and s not in self.b.nach: continue
            for q in dict.fromkeys([s, d]):
                l = self.b.nach.get(q)
                if not l or q in KEINE: continue
                if s == q and a[-1][0] in ('動詞', '形容詞') and q != d and not (n == 2 and g[0].surface() in ('お', 'ご') and l[0]['oft']): continue                         # gebeugt, aber zufällig gleich geschrieben
                laut = ''.join(hira(x.reading_form()) for x in g) if q == s else ''.join(hira(x.reading_form()) for x in g[:-1])
                e = self.b.finde(q, a[-1][0] if q == d and a[-1][0] in ('動詞', '形容詞') else '', laut)
                if not e['oft'] and (e['en'] or any(p[0] == '助詞' for p in a[1:-1])): continue
                if ist_kana(q) and not (e['oft'] and (len(q) > 3 or e['uk'] and len(q) > 2)): continue
                if a[-1][0] == '助詞' and not e['oft']: continue
                if all(p[0] in ('助詞', '助動詞') or x.surface() in STUMM for p, x in zip(a, g)): continue
                if a[0][1] == '数詞' and not e['oft']: continue
                return i + n, e, q, laut
        return i + 1, None, '', ''


norm = lambda s: unicodedata.normalize('NFC', s)


def zusatz_lesen(pfad):
    aus = {}
    for z in open(pfad, encoding='utf-8'):
        z = z.rstrip('\n')
        if not z or z[0] == '#': continue
        a, b = z.split('=', 1)
        if '>' in a: a, c = a.split('>'); b = f'>{c}={b}'
        aus[a] = b
    return aus


def laden(arbeit, daruma):
    """Wörterbuch und Zerleger, mit Zwischenspeicher, weil das Einlesen eine halbe Minute dauert."""
    import glob, os, pickle
    hier = os.path.dirname(os.path.abspath(__file__)); zd = f'{hier}/zusatz.txt'; lager = f'{arbeit}/worte.pickle'
    neu = max(os.path.getmtime(f) for f in [__file__] + ([zd] if os.path.exists(zd) else []))
    if os.path.exists(lager) and os.path.getmtime(lager) > neu: return Zerleger(pickle.load(open(lager, 'rb')))
    g = json.load(open(f'{daruma}/data/woerter.json', encoding='utf-8'))['woerter']
    b = Woerterbuch(glob.glob(f'{arbeit}/dict/jmdict-ger-*.json')[0], glob.glob(f'{arbeit}/dict/eng/*.json')[0], g, zusatz_lesen(zd))
    pickle.dump(b, open(lager, 'wb')); return Zerleger(b)
