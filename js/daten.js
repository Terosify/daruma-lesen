// Lesestand, gemerkte Wörter, Wortdatei und heruntergeladene Bücher. Alles bleibt in diesem Browser.
const NAME = 'daruma-lesen';
let db;
const oeffnen = () => (db ??= new Promise((ja, nein) => {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ja(r.result);
  r.onerror = () => { db = null; nein(r.error); };
}));
const kv = async (art, f) => {
  const d = await oeffnen();
  return new Promise((ja, nein) => {
    const t = d.transaction('kv', art), r = f(t.objectStore('kv'));
    t.oncomplete = () => ja(r?.result); t.onerror = t.onabort = () => nein(t.error);
  });
};
const lies = (k) => kv('readonly', (s) => s.get(k));

// ---------- Lesestand ----------
export const LEVEL = ['s', '0', '1', '2', '3', '4', '5'];
export const VORGABE = { level: ['s', '0'], ruby: true, gross: 1, spaeter: 0 };
export const leer = () => ({ v: 1, rev: 0, b: {}, w: [], wahl: { ...VORGABE, level: [...VORGABE.level] } });
export let S = leer();

const zahl = (x, d = 0) => (Number.isFinite(x) ? Math.max(0, Math.floor(x)) : d);
const text = (x, n) => String(x ?? '').slice(0, n);
/** Macht aus gelesenen Daten einen gültigen Stand; Unbekanntes fällt weg. Wirft, wenn es keine Sicherung ist. */
export function pruefen(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !x.b || typeof x.b !== 'object' || !Array.isArray(x.w)) throw new Error('Das ist keine Sicherung von Daruma Lesen.');
  const s = leer(); s.rev = zahl(x.rev);
  for (const [id, e] of Object.entries(x.b)) {
    if (!/^[ag]?\d+$/.test(id) || !e || typeof e !== 'object') continue;
    s.b[id] = { s: ['liest', 'ab'].includes(e.s) ? e.s : '', p: zahl(e.p), t: zahl(e.t), g: (Array.isArray(e.g) ? e.g : []).map((t) => zahl(t)).filter(Boolean) };
    if (e.o) s.b[id].o = zahl(e.o);
  }
  const da = new Set();
  for (const w of x.w) {
    if (!w?.jp || da.has(text(w.id, 160))) continue;
    const n = { id: text(w.id || `${w.jp}/${w.k ?? ''}`, 160), jp: text(w.jp, 48), k: text(w.k, 100), de: text(w.de, 120), sinne: (Array.isArray(w.sinne) ? w.sinne : []).slice(0, 4).map((l) => (Array.isArray(l) ? l : []).slice(0, 5).map((g) => text(g, 120))), satz: text(w.satz, 200), wo: text(w.wo, 40), von: text(w.von, 12), t: zahl(w.t) };
    if (Array.isArray(w.alt)) n.alt = w.alt.slice(0, 3).filter((a) => a?.[0] && a[2]?.[0]?.[0]).map((a) => [text(a[0], 48), text(a[1], 100), a[2].slice(0, 4).map((l) => (Array.isArray(l) ? l : []).slice(0, 5).map((g) => text(g, 120)))]);
    if (w.en) n.en = 1; if (w.ue) n.ue = zahl(w.ue);
    da.add(n.id); s.w.push(n);
  }
  const w = x.wahl ?? {};
  if (Array.isArray(w.level)) s.wahl.level = LEVEL.filter((l) => w.level.includes(l));
  if (typeof w.ruby === 'boolean') s.wahl.ruby = w.ruby;
  s.wahl.gross = Math.min(1.8, Math.max(0.8, Number(w.gross) || 1)); s.wahl.spaeter = zahl(w.spaeter);
  return s;
}
export async function laden() { const x = await lies('stand'); if (x) S = pruefen(x); return S; }
let kette = Promise.resolve();
/** Schreibt den ganzen Stand, eins nach dem anderen. */
export function sichern() {
  S.rev++; const kopie = structuredClone(S);
  kette = kette.catch(() => {}).then(() => kv('readwrite', (s) => s.put(kopie, 'stand')));
  return kette;
}
export async function auffrischen() { const x = await lies('stand'); if (x && x.rev > S.rev) { S = pruefen(x); return true; } return false; }
export function ersetzen(x) { const rev = S.rev; S = pruefen(x); S.rev = Math.max(rev, S.rev); return sichern(); }

/** neu, liest (auch pausiert), ab(gebrochen) oder gelesen. Wer ein gelesenes Buch wieder anfängt, liest es. */
export const status = (id) => { const e = S.b[id]; return !e ? 'neu' : e.s || (e.g.length ? 'gelesen' : 'neu'); };
export const gelesenOft = (id) => S.b[id]?.g.length ?? 0;
export const eintrag = (id) => (S.b[id] ??= { s: '', p: 0, t: 0, g: [] });

// ---------- Bücher ----------
export let BUECHER = [];
let GESCH = null;                                            // Texte der Bildergeschichten, liegen der App bei
export const buchVon = (id) => BUECHER.find((b) => b.id === id);
const holen = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); };
export async function katalog() {
  const [k, a, t] = await Promise.all([holen('data/katalog.json'), lies('wd:katalog').catch(() => null), lies('wd:texte').catch(() => null)]);
  BUECHER = [...k.buecher.map((b) => (t?.[b.id] ? { ...b, text: t[b.id] } : b)), ...(a ?? [])];
  return BUECHER;
}

// ---------- Wortdatei ----------
// Sie enthält den Buchtext mit Wörtern und ist deshalb nicht öffentlich. Der Nutzer lädt sie einmal von seinem Gerät.
let WOERTER = null, info;
export const wortInfo = async () => (info ??= (await lies('wd:info')) ?? null);
export async function wortdateiLesen(datei) {
  let strom = datei.stream();
  const anfang = new Uint8Array(await datei.slice(0, 2).arrayBuffer());
  if (anfang[0] === 0x1f && anfang[1] === 0x8b) strom = strom.pipeThrough(new DecompressionStream('gzip'));
  let x; try { x = JSON.parse(await new Response(strom).text()); } catch { throw new Error('Diese Datei lässt sich nicht lesen. Ist sie vollständig heruntergeladen?'); }
  if (x?.art !== 'daruma-lesen-wortdatei' || x.v !== 1 || !Array.isArray(x.woerter) || !x.tadoku || !Array.isArray(x.aozora)) throw new Error('Das ist nicht die Wortdatei von Daruma Lesen.');
  const d = await oeffnen(), neu = { stand: text(x.stand, 20), buecher: Object.keys(x.tadoku).length, texte: x.aozora.length, woerter: x.woerter.length };
  await new Promise((ja, nein) => {
    const t = d.transaction('kv', 'readwrite'), s = t.objectStore('kv');
    s.delete(IDBKeyRange.bound('wd:', 'wd:\uffff'));
    s.put(x.woerter, 'wd:woerter'); s.put(x.texte ?? {}, 'wd:texte'); s.put(x.aozora.map(({ a, ...k }) => k), 'wd:katalog');
    for (const [id, v] of Object.entries(x.tadoku)) s.put(v, 'wd:' + id);
    for (const b of x.aozora) s.put(b.a, 'wd:' + b.id);
    s.put(neu, 'wd:info'); t.oncomplete = ja; t.onerror = t.onabort = () => nein(t.error);
  });
  info = neu; WOERTER = null; await katalog(); return neu;
}
/** Seiten mit ihren Wörtern: bei Tadoku die Stellen auf den PDF-Seiten, sonst die Absätze. Ohne Wortdatei `null`. */
export async function inhalt(b) {
  if (b.q === 'g') { GESCH ??= await holen('data/geschichten.json'); return { woerter: GESCH.woerter, seiten: GESCH.geschichten[b.id] }; }
  const seiten = await lies('wd:' + b.id); if (!seiten) return null;
  WOERTER ??= await lies('wd:woerter'); return { woerter: WOERTER, seiten };
}

// ---------- Herunterladen ----------
const LAGER = 'lesen-buecher-1', TEILE = 'lesen-teile-1';
export const dateien = (b) => (b.q === 't' ? [`buecher/${b.id}.pdf`] : b.q === 'g' ? b.bilder : []);
const url = (p) => new URL(p, document.baseURI).href;
let DA = new Set();
export async function lagerLesen() { try { DA = new Set((await (await caches.open(LAGER)).keys()).map((r) => r.url)); } catch { DA = new Set(); } return DA; }
export const istDa = (b) => dateien(b).every((p) => DA.has(url(p)));
/** Dateien der PDF-Anzeige, die nur manche Bücher brauchen. Kommen mit dem ersten Buch, damit auch offline alles da ist. */
async function teileLaden() {
  const c = await caches.open(TEILE), l = await holen('vendor/pdfjs/liste.json');
  await Promise.all(l.map(async (p) => { const u = url('vendor/pdfjs/' + p); if (!(await c.match(u))) await c.put(u, await fetch(u)); }));
}
let teileDa;
const unterwegs = new Map();
export function buchLaden(b, melden) {
  if (unterwegs.has(b.id)) { unterwegs.get(b.id).hoerer.add(melden); return unterwegs.get(b.id).fertig; }
  const hoerer = new Set([melden]); let hat = 0;
  const fertig = (async () => {
    const c = await caches.open(LAGER);
    if (b.q === 't') await (teileDa ??= teileLaden().catch((e) => { teileDa = null; throw e; }));
    for (const p of dateien(b)) {
      const u = url(p); if (DA.has(u)) continue;
      const r = await fetch(u); if (!r.ok) throw new Error(`${p}: ${r.status}`);
      const teile = [], l = r.body.getReader();
      for (;;) { const { done, value } = await l.read(); if (done) break; teile.push(value); hat += value.length; for (const h of hoerer) h?.(Math.min(1, hat / Math.max(1, b.kb * 1024))); }
      await c.put(u, new Response(new Blob(teile), { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } })); DA.add(u);
    }
    navigator.storage?.persist?.().catch(() => {});
  })().finally(() => unterwegs.delete(b.id));
  unterwegs.set(b.id, { hoerer, fertig }); return fertig;
}
export async function buchLoeschen(b) {
  const c = await caches.open(LAGER);
  for (const p of dateien(b)) { await c.delete(url(p)); DA.delete(url(p)); }
}
export async function buchDatei(b) {
  const r = await (await caches.open(LAGER)).match(url(dateien(b)[0]));
  if (!r) throw new Error('Das Buch ist nicht heruntergeladen.');
  return r.arrayBuffer();
}
