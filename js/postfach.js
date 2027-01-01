// Übergabe an Daruma Karten. Beide Apps liegen unter derselben Adresse und teilen sich diese kleine Ablage im Browser.
// „woerter“: was hier wartet, bis Daruma es übernimmt. „kennt“: was Daruma schon hat, schreibt Daruma selbst hinein.
const oeffnen = () => new Promise((ja, nein) => {
  const r = indexedDB.open('daruma-postfach', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('woerter'); r.result.createObjectStore('kennt'); };
  r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error);
});
async function tun(ort, art, f) {
  const d = await oeffnen();
  try { return await new Promise((ja, nein) => { const t = d.transaction(ort, art), r = f(t.objectStore(ort)); t.oncomplete = () => ja(r?.result); t.onerror = t.onabort = () => nein(t.error); }); } finally { d.close(); }
}
const istKana = (s) => /^[ぁ-ゖァ-ヺー・\s]+$/.test(s);
const hira = (s) => (s || '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
const teile = (s) => (s || '').toLowerCase().split(/[,;/]/).map((x) => x.trim()).filter(Boolean);
/** Dasselbe Wort? Gleiche Lesung und Schreibung; steht eins nur in Kana, muss auch die Bedeutung passen. */
export const gleich = (a, b) => hira(a.k) === hira(b.k) && (a.jp === b.jp || ((istKana(a.jp) || istKana(b.jp)) && [...teile(a.de), ...(a.sinne ?? []).flat().flatMap(teile)].some((x) => teile(b.de).includes(x))));

let KENNT = null;
/** Wörter in Daruma Karten: [{jp, k, de}]. Bevor Daruma einmal geöffnet war, der mitgelieferte Grundwortschatz. */
export async function kenntLesen() {
  const l = await tun('kennt', 'readonly', (s) => s.get('liste')).catch(() => null);
  KENNT = Array.isArray(l) ? l : await fetch('data/daruma-grund.json').then((r) => r.json()).catch(() => []);
  return KENNT;
}
export const kenntDaruma = (w) => (KENNT ?? []).some((x) => gleich(w, x));
export const warten = () => tun('woerter', 'readonly', (s) => s.getAllKeys()).then((l) => new Set(l)).catch(() => new Set());
export async function einwerfen(liste) {
  await tun('woerter', 'readwrite', (s) => { for (const w of liste) s.put({ id: w.id, jp: w.jp, k: w.k, de: w.de, t: Date.now() }, w.id); });
}
export const zuruecknehmen = (id) => tun('woerter', 'readwrite', (s) => s.delete(id)).catch(() => {});
