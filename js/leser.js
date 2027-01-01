// Der Leser: PDF-Seiten, Bildergeschichten und fließender Text, mit antippbaren Wörtern.
import { S, buchDatei, inhalt } from './daten.js';
import { SY } from './bilder.js';

const $ = (s, w = document) => w.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const teil = (p) => new URL('../vendor/pdfjs/' + p, import.meta.url).href;
let PDF;
const pdfLaden = async () => (PDF ??= (async () => { const m = await import('../vendor/pdfjs/pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = teil('pdf.worker.min.mjs'); return m; })());

export const wortId = (w) => `${w[0]}/${w[1]}`;
const ENDE = /[。！？!?]+[」』）]*/g;
/** Der Satz um eine Textstelle. */
export function satzUm(t, von) {
  let a = 0, m; ENDE.lastIndex = 0;
  while ((m = ENDE.exec(t))) { const e = m.index + m[0].length; if (e > von) return t.slice(a, e).trim(); a = e; }
  return t.slice(a).trim();
}

/** Ein Absatz mit Lesehilfen; jedes bekannte Wort ist ein eigenes, antippbares Stück. */
export function absatzHtml(x, nr) {
  const { t, r, w } = x, nachR = new Map(r.map((q) => [q[0], q]));
  const stueck = (a, e) => { let o = ''; for (let i = a; i < e;) { const q = nachR.get(i); if (q) { o += `<ruby>${esc(t.slice(i, i + q[1]))}<rt>${esc(q[2])}</rt></ruby>`; i += q[1]; } else { let j = i + 1; while (j < e && !nachR.has(j)) j++; o += esc(t.slice(i, j)); i = j; } } return o; };
  let o = '', p = 0;
  for (const [von0, bis0, k] of w) {
    let von = Math.max(p, von0), bis = bis0; if (bis <= von) continue;
    for (const [a, n] of r) if (a < bis && a + n > bis) bis = a + n;              // Lesehilfe über eine Wortgrenze hinweg
    o += stueck(p, von) + `<span class="w" data-w="${k}" data-a="${nr}" data-v="${von0}">${stueck(von, bis)}</span>`; p = bis;
  }
  return `<p data-a="${nr}">${o + stueck(p, t.length)}</p>`;
}

/**
 * Öffnet ein Buch. `H` verbindet mit der App: ort, melde(text), wortNeu(karte, satz, seite), wortZeigen(id), menue(), seite(p, anteil, letzte), fertig(), zu().
 * Gibt {ende(), marken(), groesse(), gehe(p), dateiRest()} zurück.
 */
export async function oeffne(b, H, start = 0) {
  const daten = await inhalt(b), woerter = daten?.woerter ?? [], ac = new AbortController(), an = (z, t, f, o = {}) => z.addEventListener(t, f, { ...o, signal: ac.signal });
  let weg = false, i = 0, anzahl = 1, doc = null, auftrag = null, rest = null;
  H.ort.innerHTML = `<div class="leser"><header class="oben"><button class="rund" id="lz" aria-label="Buch schließen">${SY.zu}</button><div class="balken"><i></i></div><b id="lnr"></b><button class="rund" id="lm" aria-label="Mehr">${SY.mehr}</button></header>
    <div class="blaetter" id="bl"><p class="warte">Buch wird geöffnet …</p></div>
    <footer class="blaettern"><button class="kn hell" id="lv">Zurück</button><button class="kn" id="lw">Weiter</button></footer></div>`;
  const bl = $('#bl'), rtl = !!b.rtl;
  $('#lz').onclick = H.zu; $('#lm').onclick = H.menue;

  const markArt = (id) => { const w = S.w.find((x) => x.id === id); return w ? (w.ue ? 'alt' : 'neu') : ''; };
  function tippe(k, satz, seite) {
    const w = woerter[k]; if (!w) return;
    if (markArt(wortId(w))) H.wortZeigen(wortId(w)); else { navigator.vibrate?.(12); H.wortNeu(w, satz, seite); marken(); }
  }

  // ---------- PDF ----------
  let seiten = [], bilder = new Map();
  async function pdfStart() {
    const [pdfjs, data] = await Promise.all([pdfLaden(), buchDatei(b)]);
    auftrag = pdfjs.getDocument({ data, cMapUrl: teil('cmaps/'), cMapPacked: true, standardFontDataUrl: teil('standard_fonts/'), wasmUrl: teil('wasm/'), iccUrl: teil('iccs/'), isEvalSupported: false });
    doc = await auftrag.promise; if (weg) return;
    // Seite 2 ist in fast jedem Buch dieselbe Anleitung. Sie steht hinten beim Impressum.
    seiten = []; for (let k = 0; k <= b.ende; k++) if (!(b.vorn && k === 1)) seiten.push(k);
    anzahl = seiten.length; const s = seiten.findIndex((k) => k >= start); i = s < 0 ? anzahl - 1 : s;
  }
  const masse = () => ({ B: bl.clientWidth, H: bl.clientHeight });
  function malen(k) {
    const { B, H: hoch } = masse(), schl = `${k}/${B}/${hoch}`;
    if (!bilder.has(schl)) bilder.set(schl, (async () => {
      const s = await doc.getPage(k + 1), v1 = s.getViewport({ scale: 1 }), f = B > 1.1 * hoch && hoch < 560 ? Math.min(B, 720) / v1.width : Math.min(B / v1.width, hoch / v1.height);   // quer gehalten: volle Breite, nach unten scrollen
      const fein = Math.min(Math.max(2, devicePixelRatio || 1) * 1.3, 2600 / (v1.width * f)), v = s.getViewport({ scale: f * fein }), c = document.createElement('canvas');
      c.width = Math.round(v.width); c.height = Math.round(v.height); c.style.width = `${v1.width * f}px`; c.style.height = `${v1.height * f}px`;
      await s.render({ canvas: c, viewport: v }).promise; s.cleanup(); return c;
    })().catch((e) => { bilder.delete(schl); throw e; }));
    return bilder.get(schl);
  }
  async function pdfZeigen() {
    const k = seiten[i], uhr = setTimeout(() => { if (!weg) bl.classList.add('laedt'); }, 250);
    const c = await malen(k).finally(() => { clearTimeout(uhr); bl.classList.remove('laedt'); }); if (weg || seiten[i] !== k) return;
    const d = document.createElement('div'); d.className = 'pdfseite'; d.dataset.k = k; d.style.cssText = `width:${c.style.width};height:${c.style.height}`; d.append(c, Object.assign(document.createElement('div'), { className: 'marken' }));
    bl.replaceChildren(d); bl.scrollTo(0, 0); marken();
    for (const n of [i + 1, i - 1]) if (n >= 0 && n < anzahl) malen(seiten[n]).catch(() => {});
    if (bilder.size > 7) for (const q of [...bilder.keys()].slice(0, bilder.size - 7)) if (!q.startsWith(k + '/')) bilder.delete(q);
  }
  function pdfTipp(e) {
    const d = $('.pdfseite', bl); if (!d) return; const r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2000, y = (e.clientY - r.top) / r.height * 2000;
    if (!daten) { H.ohneWorte(); return; }
    const [saetze, l] = daten.seiten[+d.dataset.k] ?? [[], []], fx = r.width / 2000, fy = r.height / 2000; let best = null, wert = 11;
    for (const w of l) for (let q = 2; q < w.length; q += 4) {
      const dx = Math.max(w[q] - x, 0, x - w[q] - w[q + 2]) * fx, dy = Math.max(w[q + 1] - y, 0, y - w[q + 1] - w[q + 3]) * fy, a = Math.hypot(dx, dy); if (a < wert) { wert = a; best = w; }
    }
    if (best) tippe(best[0], saetze[best[1]], `S. ${+d.dataset.k + 1}`);
  }

  // ---------- Bildergeschichten ----------
  const geschSeite = () => {
    const d = document.createElement('article'); d.className = 'geschichte'; d.style.setProperty('--gross', S.wahl.gross);
    if (i === 0) d.innerHTML = `<img src="${esc(b.u)}" alt=""><h1 lang="ja">${esc(b.titel)}</h1><p class="sub klein">${b.wer.map(esc).join('<br>')}</p>`;
    else { const s = daten.seiten[i - 1]; d.innerHTML = `${s.b ? `<img src="${esc(s.b)}" alt="">` : ''}<div lang="ja">${s.a.map(absatzHtml).join('')}</div>`; }
    bl.replaceChildren(d); bl.scrollTo(0, 0); marken();
  };

  // ---------- Fließender Text ----------
  const GAP = 36; let breite = 0, anker = start;                                // erste Stelle der Seite; bleibt beim Umbrechen fest
  function textBauen(pos) {
    const d = document.createElement('div'); d.className = 'text'; d.lang = 'ja'; d.style.setProperty('--gross', S.wahl.gross);
    d.innerHTML = `<div class="spalten"><h1>${b.lesung ? rubyHtml(b.lesung) : esc(b.titel)}</h1><p class="wer">${b.wer.map(esc).join('<br>')}</p>${daten.seiten.map((a, n) => (a ? absatzHtml(a, n) : '<p class="leer" aria-hidden="true"></p>')).join('')}</div>`;
    bl.replaceChildren(d); const sp = d.firstChild; breite = d.clientWidth - 2 * parseFloat(getComputedStyle(d).paddingLeft); sp.style.columnWidth = `${breite}px`; sp.style.columnGap = `${GAP}px`;
    anzahl = Math.max(1, Math.round((sp.scrollWidth + GAP) / (breite + GAP))); i = pos ? Math.min(anzahl - 1, seiteVon(pos)) : Math.min(i, anzahl - 1); marken();
  }
  const links = (e) => { const r = e.getClientRects()[0]; return r ? r.left - $('.spalten', bl).getBoundingClientRect().left : 0; };
  const stelle = (e) => +e.dataset.a * 10000 + (+e.dataset.v || 0);
  const seiteVon = (pos) => { let l = null; for (const e of bl.querySelectorAll('[data-a]')) { if (stelle(e) > pos) break; l = e; } return l ? Math.max(0, Math.floor((links(l) + 2) / (breite + GAP))) : 0; };
  const stelleHier = () => { if (!i) return 0; for (const e of bl.querySelectorAll('[data-v]')) if (links(e) >= i * (breite + GAP) - 2) return stelle(e); return 0; };

  // ---------- gemeinsam ----------
  function marken() {
    if (weg) return;
    if (b.q === 't') {
      const d = $('.pdfseite', bl), m = d && $('.marken', d); if (!m) return; const l = daten?.seiten[+d.dataset.k]?.[1] ?? []; let o = '';
      for (const w of l) { const a = markArt(wortId(woerter[w[0]])); if (a) for (let q = 2; q < w.length; q += 4) o += `<i class="${a}" style="left:${w[q] / 20}%;top:${w[q + 1] / 20}%;width:${w[q + 2] / 20}%;height:${w[q + 3] / 20}%"></i>`; }
      m.innerHTML = o;
    } else for (const e of bl.querySelectorAll('[data-w]')) { const a = markArt(wortId(woerter[+e.dataset.w])); e.classList.toggle('neu', a === 'neu'); e.classList.toggle('alt', a === 'alt'); }
  }
  async function zeigen() {
    $('#lnr').textContent = rest ? '' : `${i + 1}/${anzahl}`; $('.oben .balken i', H.ort).style.width = `${(100 * (i + 1)) / anzahl}%`;
    $('#lv').disabled = i === 0; $('#lw').textContent = i === anzahl - 1 ? 'Fertig' : 'Weiter';
    if (b.q === 't') await pdfZeigen(); else if (b.q === 'g') geschSeite(); else $('.spalten', bl).style.transform = `translateX(${-i * (breite + GAP)}px)`;
    if (!weg && !rest) H.seite(b.q === 't' ? seiten[i] : b.q === 'g' ? i : anker, (i + 1) / anzahl, i === anzahl - 1 && anzahl > 1);
  }
  const fehler = (e) => { if (weg) return; console.error(e); H.melde('Diese Seite ließ sich nicht anzeigen.'); };
  function blaettern(n) {
    if (weg) return; if (i + n < 0) return;
    if (i + n >= anzahl) { if (rest) H.zu(); else H.fertig(); return; }
    i += n; if (b.q === 'a') anker = stelleHier(); zeigen().catch(fehler);
  }
  $('#lv').onclick = () => blaettern(-1); $('#lw').onclick = () => blaettern(1);
  an(window, 'keydown', (e) => { if ($('#blatt').open) return; if (e.key === 'ArrowRight') blaettern(rtl ? -1 : 1); if (e.key === 'ArrowLeft') blaettern(rtl ? 1 : -1); });

  // Wischen blättert; senkrecht gesetzte Bücher laufen von rechts nach links. Beim Vergrößern mit zwei Fingern ruht das Wischen.
  let ab = null, gewischt = 0; const vergroessert = () => (visualViewport?.scale ?? 1) > 1.05;
  an(bl, 'touchstart', (e) => { ab = e.touches.length === 1 && !vergroessert() ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  an(bl, 'touchend', (e) => {
    if (!ab || e.touches.length) { ab = null; return; } const dx = e.changedTouches[0].clientX - ab[0], dy = e.changedTouches[0].clientY - ab[1]; ab = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy)) { gewischt = e.timeStamp; blaettern((dx < 0) !== rtl ? 1 : -1); }
  }, { passive: true });
  if (window.visualViewport) an(visualViewport, 'resize', () => { bl.style.touchAction = vergroessert() ? 'auto' : ''; });
  an(bl, 'click', (e) => {
    if (e.timeStamp - gewischt < 350) return;
    if (b.q === 't') { pdfTipp(e); return; }
    const w = e.target.closest?.('[data-w]'); if (!w) return;
    const a = b.q === 'g' ? daten.seiten[i - 1].a[+w.dataset.a] : daten.seiten[+w.dataset.a]; tippe(+w.dataset.w, satzUm(a.t, +w.dataset.v), `S. ${i + 1}`);
  });
  let uhr; an(window, 'resize', () => { if (vergroessert()) return; clearTimeout(uhr); uhr = setTimeout(() => { if (weg) return; if (b.q === 'a') textBauen(anker); zeigen().catch(fehler); }, 200); });

  if (b.q === 't') await pdfStart();
  else if (!daten) throw new Error('Für dieses Buch brauchst du die Wortdatei.');
  else if (b.q === 'g') { anzahl = daten.seiten.length + 1; i = Math.min(start, anzahl - 1); } else { await document.fonts?.ready; textBauen(start); }
  if (!weg) await zeigen();
  return {
    ende() { weg = true; ac.abort(); bilder.clear(); auftrag?.destroy().catch(() => {}); },
    marken,
    groesse() { if (b.q === 'a') { textBauen(anker); zeigen().catch(fehler); } else if (b.q === 'g') geschSeite(); },
    zurueck() { if (rest) { ({ seiten, anzahl, i } = rest); rest = null; } zeigen().catch(fehler); },
    /** Impressum und Anleitung des Hefts, die beim Lesen übersprungen werden. */
    impressum() { rest ??= { seiten, anzahl, i }; seiten = []; for (let k = b.ende + 1; k < b.zahl; k++) seiten.push(k); if (b.vorn) seiten.push(1); anzahl = seiten.length; i = 0; zeigen().catch(fehler); },
    amRest: () => !!rest,
  };
}
export const rubyHtml = (s) => esc(s).replace(/([一-龯々〆ヶ]+|[ァ-ヺーA-Za-z0-9０-９]+)《([^》]*)》/g, '<ruby>$1<rt>$2</rt></ruby>');
