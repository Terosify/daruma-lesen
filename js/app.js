// Oberfläche: Start, Regal, Buch, Leser, gemerkte Wörter, Einstellungen.
import * as D from './daten.js';
import { S, LEVEL, status } from './daten.js';
import { oeffne, rubyHtml, wortId } from './leser.js';
import * as P from './postfach.js';
import { SY, landschaft, leserBild, textUmschlag } from './bilder.js';

const $ = (s, w = document) => w.querySelector(s);
const seite = $('#seite'), leiste = $('#leiste'), blatt = $('#blatt');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mal = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const nenne = (l) => (l === 's' ? 'Start' : `Level ${l}`);
const mb = (kb) => (kb >= 10240 ? `${Math.round(kb / 1024)} MB` : `${Math.max(0.1, kb / 1024).toFixed(1).replace('.', ',')} MB`);
const tag = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const DARUMA = '../daruma-karten/';

// ---------- Meldungen und Dialog ----------
let meldUhr;
function melde(text, knopf, tun, dauer = 5000) {
  const d = document.createElement('div'); d.append(Object.assign(document.createElement('span'), { textContent: text }));
  if (knopf) { const b = Object.assign(document.createElement('button'), { textContent: knopf }); b.onclick = (e) => { e.stopPropagation(); $('#meldung').replaceChildren(); tun(); }; d.append(b); }
  d.onclick = () => $('#meldung').replaceChildren(); $('#meldung').replaceChildren(d); clearTimeout(meldUhr);
  if (dauer) meldUhr = setTimeout(() => $('#meldung').replaceChildren(), dauer);
}
function zeigeBlatt(html, an) {
  blatt.innerHTML = html; blatt.onclick = (e) => { if (e.target === blatt || e.target.closest('[data-zu]')) blatt.close(); };
  if (!blatt.open) blatt.showModal(); blatt.scrollTop = 0; an?.(blatt);
}
const frage = (titel, text, ja, art = '') => new Promise((fertig) => {
  zeigeBlatt(`<h2>${esc(titel)}</h2><p>${esc(text)}</p><div class="stapel"><button class="kn ${art}" id="ja">${esc(ja)}</button><button class="kn hell" data-zu>Abbrechen</button></div>`, (b) => {
    let ok = false; $('#ja', b).onclick = () => { ok = true; b.close(); }; b.addEventListener('close', () => fertig(ok), { once: true });
  });
});
const speichern = () => D.sichern().catch(() => melde('Der Lesestand ließ sich nicht speichern. Ist der Speicher voll?', null, null, 9000));

// ---------- Bausteine ----------
const umschlag = (b) => (b.u ? `<img src="${esc(b.u)}" alt="" loading="lazy" decoding="async">` : textUmschlag(b, esc));
const anteil = (b) => (S.b[b.id]?.o ?? 0) / 100;
function karte(b) {
  const s = status(b.id), n = D.gelesenOft(b.id);
  return `<button class="buch" data-buch="${b.id}"><span class="deckel ${b.q}">${umschlag(b)}<em class="lv l${b.l}">${b.l === 's' ? 'Start' : b.l}</em>${n && s !== 'liest' ? `<em class="st gut">${SY.haken}</em>` : ''}${s === 'liest' ? `<i class="weit"><i style="width:${anteil(b)}%"></i></i>` : ''}</span>
  <b lang="ja">${esc(b.titel)}</b><small>${s === 'liest' ? `${Math.round(anteil(b))} % gelesen` : s === 'ab' ? 'Abgebrochen' : n > 1 ? `${n}× gelesen` : n ? 'Gelesen' : b.q === 'a' ? `${b.zeichen.toLocaleString('de-DE')} Zeichen` : mal(b.n, 'Seite', 'Seiten')}</small></button>`;
}
const buecherAn = () => { for (const x of seite.querySelectorAll('[data-buch]')) x.onclick = () => buchBlatt(D.buchVon(x.dataset.buch)); };
const dateiKnopf = () => '<button class="kn blau" id="wd">Wortdatei auswählen</button><input type="file" id="wf" hidden>';
function dateiAn(danach) {
  if (!$('#wd')) return;
  $('#wd').onclick = () => $('#wf').click();
  $('#wf').onchange = async (e) => {
    const d = e.target.files[0]; e.target.value = ''; if (!d) return; const k = $('#wd'); k.disabled = true; k.textContent = 'Wird eingelesen …';
    try { const i = await D.wortdateiLesen(d); navigator.storage?.persist?.().catch(() => {}); melde(`Fertig. ${i.buecher} Bücher haben jetzt antippbare Wörter, ${i.texte} Geschichten sind dazugekommen.`, null, null, 7000); } catch (f) { console.error(f); melde(f.message, null, null, 8000); }
    danach();
  };
}

// ---------- Start ----------
let ansicht = '', installieren = null;
const ZIEL = 10;
async function start() {
  const zuletzt = D.BUECHER.filter((b) => status(b.id) === 'liest').sort((a, b) => S.b[b.id].t - S.b[a.id].t);
  const fertig = D.BUECHER.filter((b) => D.gelesenOft(b.id)), wi = await D.wortInfo().catch(() => null); if (ansicht !== 'start') return;
  const meine = LEVEL.filter((l) => S.wahl.level.includes(l)), hoch = meine.at(-1), naechstes = LEVEL[LEVEL.indexOf(hoch) + 1];
  const imHohen = fertig.filter((b) => b.l === hoch).length, bereit = naechstes && imHohen >= Math.max(ZIEL, S.wahl.spaeter);
  const offen = S.w.filter((w) => !w.ue).length;
  const reihe = (l) => { const x = D.BUECHER.filter((b) => b.l === l && status(b.id) === 'neu').sort((a, b) => 'tga'.indexOf(a.q) - 'tga'.indexOf(b.q) || a.n - b.n); return x.length ? `<section class="block"><div class="kz"><h2>${nenne(l)}</h2><button class="leise" data-alle="${l}">Alle ansehen</button></div><div class="reihe">${x.slice(0, 12).map(karte).join('')}</div></section>` : ''; };
  seite.innerHTML = `<div class="kopf">${landschaft({ links: fertig.length > 0, rechts: fertig.length > 0 && !zuletzt.length, froh: fertig.length > 0 })}
    <div class="werte"><span class="wert">${SY.buch}<span>${fertig.length}</span><span class="wk">gelesen</span></span></div></div>
  <section class="heute">${zuletzt.length ? `<h1>Weiterlesen</h1>${zuletzt.slice(0, 1).map((b) => `<button class="weiter" data-weiter="${b.id}"><span class="deckel ${b.q}">${umschlag(b)}</span><span><b lang="ja">${esc(b.titel)}</b><small>${nenne(b.l)}, ${Math.round(anteil(b))} % gelesen</small><span class="balken"><i style="width:${anteil(b)}%"></i></span></span></button>`).join('')}<button class="kn" data-weiter="${zuletzt[0].id}">Weiterlesen</button>` : `<h1>${fertig.length ? 'Was liest du als Nächstes?' : 'Such dir ein Buch aus'}</h1><p class="sub">Fang leicht an, überspring Schwieriges, und leg weg, was dir nicht gefällt.</p>`}</section>
  ${!wi ? `<div class="kasten"><h2>Wörter antippen einrichten</h2><p>Wähl die Wortdatei aus, die du von Claude bekommen hast. Danach kannst du in den Büchern Wörter antippen, und die 100 Aozora-Geschichten kommen dazu. Die Datei bleibt auf deinem Gerät.</p>${dateiKnopf()}</div>` : ''}
  ${bereit ? `<div class="kasten"><h2>Bereit für ${nenne(naechstes)}?</h2><p>Du hast ${mal(imHohen, 'Buch', 'Bücher')} aus ${nenne(hoch)} gelesen.</p><div class="zwei"><button class="kn blau" id="hoch">Dazunehmen</button><button class="kn hell" id="spaeter">Noch nicht</button></div></div>` : ''}
  ${zuletzt.length > 1 ? `<section class="block"><h2>Auch angefangen</h2><div class="reihe">${zuletzt.slice(1, 13).map(karte).join('')}</div></section>` : ''}
  ${offen ? `<section class="block"><h2>Gemerkte Wörter</h2><p class="sub">${offen === 1 ? 'Ein Wort wartet' : `${offen} Wörter warten`} noch auf Daruma Karten.</p><button class="kn hell" id="zw">Wörter ansehen</button></section>` : ''}
  ${installieren ? '<div class="kasten"><h2>Als App installieren</h2><p>Dann liegt Daruma Lesen auf deinem Startbildschirm und öffnet ohne Browserleiste.</p><button class="kn blau" id="inst">Installieren</button></div>' : ''}
  ${meine.map(reihe).join('')}
  <section class="block"><h2>So weit bist du</h2>${LEVEL.map((l) => { const a = D.BUECHER.filter((b) => b.l === l), g = a.filter((b) => D.gelesenOft(b.id)).length; return a.length ? `<button class="lz" data-alle="${l}"><b>${nenne(l)}</b><span class="balken"><i style="width:${(100 * g) / a.length}%"></i></span><span>${g} von ${a.length}</span></button>` : ''; }).join('')}</section>`;
  buecherAn(); dateiAn(start);
  for (const x of seite.querySelectorAll('[data-weiter]')) x.onclick = () => gehe('lesen/' + x.dataset.weiter);
  for (const x of seite.querySelectorAll('[data-alle]')) x.onclick = () => { R.l = x.dataset.alle; R.art = 'offen'; gehe('regal'); };
  const an = (id, f) => { const b = $('#' + id); if (b) b.onclick = f; };
  an('zw', () => gehe('woerter')); an('hoch', () => { S.wahl.level.push(naechstes); S.wahl.spaeter = 0; speichern(); start(); }); an('spaeter', () => { S.wahl.spaeter = imHohen + 5; speichern(); start(); });
  an('inst', async () => { installieren.prompt(); await installieren.userChoice; installieren = null; start(); });
}

// ---------- Regal ----------
const R = { l: '', art: 'offen', q: '' };
const ARTEN = { offen: ['Ungelesen', (b) => status(b.id) !== 'gelesen' && status(b.id) !== 'ab'], gelesen: ['Gelesen', (b) => D.gelesenOft(b.id) > 0], ab: ['Abgebrochen', (b) => status(b.id) === 'ab'], alle: ['Alle', () => true] };
function regal() {
  if (!R.l) R.l = S.wahl.level.find((l) => D.BUECHER.some((b) => b.l === l && status(b.id) === 'neu')) ?? 's';
  seite.innerHTML = `<header class="titel"><h1>Regal</h1></header><input type="search" id="q" placeholder="Titel suchen" aria-label="Titel suchen" value="${esc(R.q)}">
  <div class="chips" id="cl">${LEVEL.map((l) => `<button class="chip" data-l="${l}" aria-pressed="${l === R.l}">${nenne(l)}</button>`).join('')}</div><div class="chips klein2" id="ca">${Object.entries(ARTEN).map(([k, [n]]) => `<button class="chip" data-a="${k}" aria-pressed="${k === R.art}">${n}</button>`).join('')}</div><div id="rl"></div>`;
  $('#q').oninput = (e) => { R.q = e.target.value.trim(); liste(); };
  for (const x of $('#cl').children) x.onclick = () => { R.l = x.dataset.l; R.q = ''; regal(); };
  for (const x of $('#ca').children) x.onclick = () => { R.art = x.dataset.a; regal(); };
  $('#cl [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); liste();
}
const hira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).toLowerCase();
function liste() {
  const q = hira(R.q), da = D.BUECHER.filter((b) => (q ? hira(b.titel + ' ' + (b.such ?? '') + ' ' + b.wer.join(' ')).includes(q) : b.l === R.l && ARTEN[R.art][1](b)));
  const laden = q ? [] : D.BUECHER.filter((b) => b.l === R.l && D.dateien(b).length && !D.istDa(b) && ['neu', 'liest'].includes(status(b.id))), kb = laden.reduce((n, b) => n + b.kb, 0);
  const gruppe = (k, t) => { const x = da.filter((b) => b.q === k); return x.length ? `<section class="block"><h2>${t}</h2><div class="gitter2">${x.map(karte).join('')}</div></section>` : ''; };
  $('#rl').innerHTML = `${laden.length ? `<button class="kn hell" id="alles">${SY.laden} ${nenne(R.l)} herunterladen (${mb(kb)})</button>` : ''}
    ${gruppe('t', 'Tadoku-Bücher')}${gruppe('g', 'Bildergeschichten')}${gruppe('a', 'Aozora Bunko')}
    ${da.length ? '' : `<p class="sub leerer">${q ? 'Kein Titel passt dazu.' : R.art === 'offen' ? 'Hier hast du alles gelesen.' : 'Hier ist noch nichts.'}</p>`}`;
  buecherAn(); if ($('#alles')) $('#alles').onclick = () => levelLaden(laden, R.l);
}
let laedt = null;
async function levelLaden(l, name) {
  if (laedt) { melde('Es wird schon ein Level geladen.'); return; }
  laedt = { stopp: false }; const ich = laedt; let n = 0;
  const sag = (p = 0) => { if (!ich.stopp) melde(`${nenne(name)}: ${n} von ${l.length} geladen${p ? ` (${Math.round(p * 100)} %)` : ''}`, 'Anhalten', () => { ich.stopp = true; laedt = null; melde('Angehalten. Geladene Bücher bleiben da.'); }, 0); };
  sag();
  try { for (const b of l) { if (ich.stopp) return; await D.buchLaden(b, (p) => sag(p)); n++; sag(); } melde(`${nenne(name)} ist jetzt ohne Internet lesbar.`); } catch (e) { console.error(e); if (!ich.stopp) melde(netzFehler(e), null, null, 8000); } finally { if (laedt === ich) laedt = null; if (ansicht === 'regal') liste(); }
}
const netzFehler = (e) => (e?.name === 'QuotaExceededError' ? 'Auf dem Gerät ist nicht genug Platz.' : navigator.onLine === false ? 'Dafür brauchst du Internet.' : 'Das Laden hat nicht geklappt. Prüfe die Verbindung.');

// ---------- Ein Buch ----------
const LIZENZ = { 'by-nc-nd/4.0': 'CC BY-NC-ND 4.0', 'by/3.0': 'CC BY 3.0', 'by-nc/3.0': 'CC BY-NC 3.0', 'by/4.0': 'CC BY 4.0', 'by-nc/4.0': 'CC BY-NC 4.0' };
function quelle(b) {
  const l = LIZENZ[b.liz] ? `<a href="https://creativecommons.org/licenses/${b.liz}/" target="_blank" rel="noopener">${LIZENZ[b.liz]}</a>` : '';
  if (b.q === 't') return `Quelle: <a href="https://tadoku.org/japanese/book/${b.id}/" target="_blank" rel="noopener">NPO多言語多読, tadoku.org</a>, ${l}, unverändert`;
  if (b.q === 'g') return `Quelle: <a href="https://github.com/global-asp/global-asp" target="_blank" rel="noopener">Global African Storybook</a>, ${l}. Lesehilfen ergänzt.`;
  return `Quelle: <a href="https://www.aozora.gr.jp/cards/${b.karte}.html" target="_blank" rel="noopener">青空文庫 (Aozora Bunko)</a>. Lesehilfen ergänzt.</p><details class="quelle"><summary>Vorlage und Mitwirkende</summary><p lang="ja" style="white-space:pre-line;font-size:13px">${esc(b.nach)}</p></details><p class="quelle">`;
}
function buchBlatt(b) {
  const s = status(b.id), e = S.b[b.id], n = D.gelesenOft(b.id), da = D.istDa(b), hat = D.dateien(b).length > 0;
  zeigeBlatt(`<div class="bb"><span class="deckel ${b.q}">${umschlag(b)}</span><div><h2 lang="ja">${b.lesung ? rubyHtml(b.lesung) : esc(b.titel)}</h2><p class="klein sub" lang="ja">${b.wer.map(esc).join('<br>')}</p>
    <p class="klein"><b>${nenne(b.l)}</b>${b.g ? ' (geschätzt)' : ''}, ${b.q === 'a' ? `${b.zeichen.toLocaleString('de-DE')} Zeichen` : mal(b.n, 'Seite', 'Seiten')}</p>${n ? `<p class="klein sub">${n > 1 ? `${n}× gelesen, zuletzt` : 'Gelesen'} am ${tag(e.g.at(-1))}</p>` : ''}</div></div>
    ${b.text ? `<p class="klein" lang="ja">${rubyHtml(b.text)}</p>` : ''}
    <div class="stapel"><button class="kn" id="los">${s === 'liest' ? `Weiterlesen (${Math.round(anteil(b))} %)` : n ? 'Noch einmal lesen' : 'Lesen'}</button>
    ${s === 'liest' ? '<button class="kn hell" id="vorn">Von vorn anfangen</button>' : ''}
    ${hat ? `<button class="kn hell" id="dl">${da ? 'Vom Gerät löschen' : `${SY.laden} Herunterladen (${mb(b.kb)})`}</button>` : ''}
    <div class="paar">${s !== 'gelesen' ? '<button class="leise" id="gel">Als gelesen markieren</button>' : ''}${s === 'liest' ? '<button class="leise" id="ab">Abbrechen</button>' : ''}${e && (n || s === 'ab') ? '<button class="leise" id="zur">Auf ungelesen setzen</button>' : ''}</div></div>
    <p class="quelle">${quelle(b)}</p>`, (bl) => {
    const an = (id, f) => { const x = $('#' + id, bl); if (x) x.onclick = f; }, neu = () => { bl.close(); neuZeichnen(); };
    an('los', () => { bl.close(); gehe('lesen/' + b.id); }); an('vorn', () => { Object.assign(D.eintrag(b.id), { p: 0, o: 0 }); speichern(); bl.close(); gehe('lesen/' + b.id); });
    an('dl', async (ev) => {
      const k = ev.currentTarget; if (da) { await D.buchLoeschen(b); melde('Vom Gerät gelöscht. Deine Seite bleibt gemerkt.'); neu(); return; }
      k.disabled = true; try { await D.buchLaden(b, (p) => { k.textContent = `Lädt … ${Math.round(p * 100)} %`; }); melde('Heruntergeladen.'); if (bl.open) neu(); } catch (f) { console.error(f); k.disabled = false; k.textContent = 'Nochmal versuchen'; melde(netzFehler(f)); }
    });
    an('gel', async () => { fertigLesen(b); await aufraeumen(b); neu(); melde('Als gelesen markiert.', 'Rückgängig', () => { ungelesen(b); neuZeichnen(); }); });
    an('ab', async () => { abbrechen(b); await aufraeumen(b); neu(); melde('Abgebrochen. Nicht schlimm, such dir etwas, das mehr Spaß macht.'); });
    an('zur', () => { delete S.b[b.id]; speichern(); neu(); });
  });
}
function fertigLesen(b) { const e = D.eintrag(b.id); e.g.push(Date.now()); e.s = ''; e.p = 0; e.o = 0; e.t = Date.now(); e.weg = 1; speichern(); }
function ungelesen(b) { const e = D.eintrag(b.id); e.g.pop(); if (!e.g.length) delete S.b[b.id]; speichern(); }
function abbrechen(b) { const e = D.eintrag(b.id); e.s = 'ab'; e.t = Date.now(); e.weg = 1; speichern(); }
/** Gelesenes und Abgebrochenes macht Platz, aber erst wenn das Buch zu ist. */
async function aufraeumen(b) {
  const e = S.b[b.id]; if (!e?.weg) return; delete e.weg; speichern();
  if (e.s !== 'liest') await D.buchLoeschen(b).catch(console.error);
}

// ---------- Lesen ----------
let L = null, platz = 0;
async function lesen(id) {
  const b = D.buchVon(id); if (!b) { gehe('regal'); return; }
  document.body.classList.add('liest'); leiste.hidden = true; if (!laedt) $('#meldung').replaceChildren();
  const ich = { b, zu: false, gemerkt: false }; L = ich;
  const e = D.eintrag(b.id), neuAnfang = e.s !== 'liest'; if (neuAnfang) Object.assign(e, { s: 'liest', p: e.s === 'ab' ? e.p : 0, o: e.s === 'ab' ? e.o ?? 0 : 0 }); delete e.weg; e.t = Date.now(); speichern();
  if (!D.istDa(b)) {
    seite.innerHTML = `<div class="ladet">${leserBild({ links: true })}<h2>Buch wird geladen</h2><div class="balken"><i style="width:0"></i></div><button class="leise" id="az">Abbrechen</button></div>`; $('#az').onclick = () => zurueck();
    try { await D.buchLaden(b, (p) => { const x = $('.ladet .balken i'); if (x) x.style.width = `${p * 100}%`; }); } catch (f) { console.error(f); if (L === ich) { if (neuAnfang && !e.p && !e.g.length) { delete S.b[b.id]; speichern(); } melde(netzFehler(f), null, null, 7000); zurueck(); } return; }
    if (L !== ich) return;
  }
  const H = {
    ort: seite, melde, zu: () => (ich.leser?.amRest() ? (ich.leser.zurueck(), endeZeigen(b)) : zurueck()), menue: () => menue(b), fertig: () => { if (!ich.durch) { ich.durch = true; fertigLesen(b); } endeZeigen(b); },
    seite(p, a, letzte) { if (L !== ich) return; const x = D.eintrag(b.id); if (letzte && !ich.durch) { ich.durch = true; fertigLesen(b); return; } if (ich.durch) return; x.s = 'liest'; x.p = p; x.o = Math.round(a * 10000); x.t = Date.now(); speichern(); },
    ohneWorte: () => { if (!ich.gemerkt) { ich.gemerkt = true; melde('Zum Antippen von Wörtern fehlt noch die Wortdatei.', 'Einrichten', () => gehe('optionen'), 7000); } },
    wortNeu(w, satz, wo) { const de = w[2][0]?.[0] ?? ''; S.w.push({ id: wortId(w), jp: w[0], k: w[1], de, sinne: w[2], ...(w[3] ? { en: 1 } : {}), ...(w[4] ? { alt: w[4] } : {}), satz, wo, von: b.id, t: Date.now() }); speichern(); },
    wortZeigen: (wid) => wortBlatt(wid, () => L?.leser?.marken()),
  };
  try { ich.leser = await oeffne(b, H, e.p); if (L !== ich) ich.leser.ende(); }
  catch (f) { console.error(f); if (L !== ich) return; melde(f.message?.startsWith('Für dieses') ? f.message : 'Das Buch ließ sich nicht öffnen.', null, null, 7000); zurueck(); }
}
const zurueck = () => { if (history.state?.in) history.back(); else gehe('start'); };
async function verlassen() { const l = L; if (!l) return; L = null; l.leser?.ende(); document.body.classList.remove('liest'); await aufraeumen(l.b); }
function menue(b) {
  const w = S.wahl, hier = S.w.filter((x) => x.von === b.id).length;
  zeigeBlatt(`<h2 lang="ja">${esc(b.titel)}</h2>
  ${b.q !== 't' ? `<div class="schalter" style="cursor:default"><span>Schriftgröße</span><span class="zaehler"><button id="kl" aria-label="Kleiner">−</button><b id="gr">${Math.round(w.gross * 100)} %</b><button id="gl" aria-label="Größer">+</button></span></div><button class="schalter" role="switch" id="rb" aria-checked="${w.ruby}"><span>Lesehilfen über Kanji</span><i></i></button>` : '<p class="klein sub">Zum Vergrößern zieh die Seite mit zwei Fingern auf.</p>'}
  <p class="klein sub">Ein Tipp merkt ein Wort, ein zweiter zeigt die Bedeutung.${hier ? ` In diesem Buch hast du dir ${mal(hier, 'Wort', 'Wörter')} gemerkt.` : ''}</p>
  <div class="stapel"><button class="kn hell" id="gel">Als gelesen markieren</button><button class="kn hell" id="ab">Buch abbrechen</button><button class="leise" data-zu>Weiterlesen</button></div><p class="quelle">${quelle(b)}</p>`, (bl) => {
    const an = (id, f) => { const x = $('#' + id, bl); if (x) x.onclick = f; };
    const gr = (d) => () => { w.gross = Math.round(Math.min(1.8, Math.max(0.8, w.gross + d)) * 10) / 10; $('#gr', bl).textContent = `${Math.round(w.gross * 100)} %`; speichern(); L?.leser?.groesse(); }; an('kl', gr(-0.1)); an('gl', gr(0.1));
    an('rb', (e) => { w.ruby = !w.ruby; e.currentTarget.setAttribute('aria-checked', w.ruby); rubyAn(); speichern(); L?.leser?.groesse(); });
    an('gel', () => { bl.close(); if (!L.durch) { L.durch = true; fertigLesen(b); } endeZeigen(b); }); an('ab', () => { bl.close(); L.durch = true; abbrechen(b); zurueck(); melde('Abgebrochen. Nicht schlimm, such dir etwas, das mehr Spaß macht.'); });
  });
}
const rubyAn = () => document.body.classList.toggle('ohneruby', !S.wahl.ruby);
/** Nach der letzten Seite: die Wörter, die du dir in diesem Buch selbst gemerkt hast. Die App schlägt keine vor. */
function endeZeigen(b) {
  let e = $('#ende'); if (!e) { e = document.createElement('section'); e.id = 'ende'; $('.leser').append(e); }
  const l = S.w.filter((w) => w.von === b.id && !w.ue), n = D.gelesenOft(b.id);
  e.innerHTML = `<div class="ende">${leserBild({ links: true, rechts: true, froh: true })}<h1>Geschafft!</h1><p class="sub"><span lang="ja">${esc(b.titel)}</span>${n > 1 ? ` hast du jetzt ${n}× gelesen.` : ' ist gelesen.'}</p></div>
  ${l.length ? `<section class="block"><h2>${l.length === 1 ? 'Dein gemerktes Wort' : `Deine ${l.length} gemerkten Wörter`}</h2><div>${l.map(wortZeile).join('')}</div><button class="kn blau" id="ueb">${SY.karten} ${l.length === 1 ? 'Wort' : `${l.length} Wörter`} an Daruma geben</button></section>` : ''}
  <div class="stapel"><button class="kn ${l.length ? 'hell' : ''}" id="ez">Zurück zum Regal</button><div class="paar"><button class="leise" id="eb">Noch einmal blättern</button>${b.q === 't' && b.zahl > b.ende + 1 ? '<button class="leise" id="ei">Impressum</button>' : ''}<button class="leise" id="en">Doch nicht gelesen</button></div></div>`;
  e.scrollTop = 0; woerterAn(e, () => endeZeigen(b)); const weg = () => e.remove();
  if ($('#ueb', e)) $('#ueb', e).onclick = async () => { await uebergeben(l); if ($('#ende')) endeZeigen(b); };
  $('#ez', e).onclick = zurueck; $('#eb', e).onclick = weg; if ($('#ei', e)) $('#ei', e).onclick = () => { weg(); L.leser.impressum(); };
  $('#en', e).onclick = () => { const o = D.eintrag(b.id); o.g.pop(); Object.assign(o, { s: 'liest', p: b.q === 't' ? b.ende : 0, o: 9900 }); delete o.weg; L.durch = true; speichern(); zurueck(); };
}

// ---------- Gemerkte Wörter ----------
let WARTET = new Set();
const jpHtml = (w) => (w.k && w.k !== w.jp ? `<ruby>${esc(w.jp)}<rt>${esc(w.k)}</rt></ruby>` : esc(w.jp));
const wortZeile = (w) => `<div class="wz"><button class="t" data-wort="${esc(w.id)}"><b lang="ja">${jpHtml(w)}</b><span>${esc(w.de) || '<em>Bedeutung fehlt</em>'}${w.ue ? '' : P.kenntDaruma(w) ? ' <em>· schon in Daruma</em>' : ''}</span></button><button class="rund" data-raus="${esc(w.id)}" aria-label="${esc(w.jp)} vergessen">${SY.zu}</button></div>`;
function woerterAn(wo, danach) {
  for (const x of wo.querySelectorAll('[data-wort]')) x.onclick = () => wortBlatt(x.dataset.wort, danach);
  for (const x of wo.querySelectorAll('[data-raus]')) x.onclick = () => { vergessen(x.dataset.raus, danach); danach(); };
}
function vergessen(id, danach) {
  const i = S.w.findIndex((w) => w.id === id); if (i < 0) return; const [w] = S.w.splice(i, 1); speichern(); if (w.ue) P.zuruecknehmen(id); L?.leser?.marken();
  melde(`${w.jp} ist vergessen.`, 'Rückgängig', () => { S.w.splice(i, 0, w); if (w.ue && WARTET.has(id)) P.einwerfen([w]); speichern(); L?.leser?.marken(); danach?.(); });
}
function wortBlatt(id, danach) {
  const w = S.w.find((x) => x.id === id); if (!w) return; const b = D.buchVon(w.von), da = !w.ue && P.kenntDaruma(w);
  const satz = esc(w.satz);
  zeigeBlatt(`<div class="gross"><span class="jp" lang="ja" style="--g:${w.jp.length > 6 ? 34 : 52}px">${jpHtml(w)}</span></div>
    ${w.sinne.length ? `<div class="sinne">${w.sinne.map((l) => `<div>${l.map((g) => `<button class="chip" data-g="${esc(g)}" aria-pressed="${g === w.de}">${esc(g)}</button>`).join('')}</div>`).join('')}</div><p class="klein sub">${w.en ? 'Dafür gibt es nur eine englische Erklärung. ' : ''}Die blaue Bedeutung kommt auf die Karte. Tipp eine andere an, wenn sie besser passt.</p>` : '<p class="klein sub">Für dieses Wort steht nichts im Wörterbuch, vielleicht ist es ein Name. Du kannst selbst eine Bedeutung eintragen.</p>'}
    ${w.alt?.length ? `<div class="sinne"><p class="klein"><b>Klingt gleich. Passt eins davon besser?</b></p><div>${w.alt.map((a, i) => `<button class="chip" data-alt="${i}"><span lang="ja">${esc(a[0])}</span> ${esc(a[2][0][0])}</button>`).join('')}</div></div>` : ''}
    ${satz ? `<p class="satz" lang="ja">${satz}</p><p class="klein sub">${b ? `<span lang="ja">${esc(b.titel)}</span>` : ''}${w.wo ? `, ${esc(w.wo)}` : ''}</p>` : ''}
    ${da ? '<p class="klein"><b>Daruma Karten kennt das Wort schon.</b> Es wird nicht doppelt angelegt.</p>' : w.ue ? `<p class="klein"><b>${WARTET.has(w.id) ? 'Wartet in Daruma Karten auf dich.' : 'Liegt in Daruma Karten.'}</b></p>` : ''}
    <details${w.sinne.length ? '' : ' open'}><summary>Selbst ändern</summary><div class="stapel" style="margin-top:10px"><label class="feld">Deutsch<input type="text" id="wde" maxlength="120" autocomplete="off" value="${esc(w.de)}"></label><div class="zwei"><label class="feld">Japanisch<input type="text" id="wjp" lang="ja" maxlength="48" autocomplete="off" value="${esc(w.jp)}"></label><label class="feld">Lesung in Kana<input type="text" id="wk" lang="ja" maxlength="100" autocomplete="off" value="${esc(w.k)}"></label></div></div></details>
    <div class="zwei"><button class="kn hell" id="raus">Vergessen</button><button class="kn" data-zu>Fertig</button></div>`, (bl) => {
    const nimm = () => { const de = $('#wde', bl).value.trim(), jp = $('#wjp', bl).value.trim(), k = $('#wk', bl).value.trim(); if (de !== w.de || (jp && jp !== w.jp) || k !== w.k) { w.de = de; if (jp) w.jp = jp; w.k = k; speichern(); } };
    for (const x of bl.querySelectorAll('[data-g]')) x.onclick = () => { $('#wde', bl).value = x.dataset.g; for (const y of bl.querySelectorAll('[data-g]')) y.setAttribute('aria-pressed', y === x); nimm(); };
    for (const x of bl.querySelectorAll('[data-alt]')) x.onclick = () => { const i = +x.dataset.alt, [jp, k, sinne] = w.alt[i]; w.alt[i] = [w.jp, w.k, w.sinne]; Object.assign(w, { jp, k, sinne, de: sinne[0][0] }); delete w.en; speichern(); nochmal = true; wortBlatt(id, danach); };
    let weg = false, nochmal = false; $('#raus', bl).onclick = () => { weg = true; bl.close(); vergessen(id, danach); };
    bl.addEventListener('close', () => { if (!weg && !nochmal) nimm(); danach?.(); }, { once: true });
  });
}
async function uebergeben(l) {
  await P.kenntLesen(); const ohne = l.filter((w) => !w.de || !w.k), gut = l.filter((w) => w.de && w.k), doppelt = gut.filter(P.kenntDaruma), neu = gut.filter((w) => !doppelt.includes(w));
  try { await P.einwerfen(neu); } catch (e) { console.error(e); melde('Die Übergabe hat nicht geklappt. Deine Wörter sind noch hier.'); return; }
  const t = Date.now(); for (const w of gut) w.ue = t; await speichern(); WARTET = await P.warten(); L?.leser?.marken();
  const teile = [neu.length && `${mal(neu.length, 'Wort wartet', 'Wörter warten')} jetzt in Daruma Karten.`, doppelt.length && `${mal(doppelt.length, 'Wort war', 'Wörter waren')} dort schon.`, ohne.length && `${mal(ohne.length, 'Wort braucht', 'Wörter brauchen')} noch Bedeutung oder Lesung.`].filter(Boolean);
  melde(teile.join(' '), neu.length ? 'Daruma öffnen' : null, () => { location.href = DARUMA; }, 9000);
}
async function woerterSeite() {
  [WARTET] = await Promise.all([P.warten(), P.kenntLesen()]); if (ansicht !== 'woerter') return;
  const neu = S.w.filter((w) => !w.ue).reverse(), alt = S.w.filter((w) => w.ue).sort((a, b) => b.ue - a.ue), wartend = alt.filter((w) => WARTET.has(w.id)).length;
  seite.innerHTML = `<header class="titel"><h1>Gemerkte Wörter</h1><p class="sub">${S.w.length ? 'Hier steht nur, was du selbst beim Lesen angetippt hast.' : 'Tipp beim Lesen auf ein Wort, das du nicht kennst. Dann steht es hier.'}</p></header>
  ${neu.length ? `<button class="kn blau" id="ueb">${SY.karten} ${neu.length === 1 ? 'Wort' : `Alle ${neu.length}`} an Daruma geben</button><section>${neu.map(wortZeile).join('')}</section>` : S.w.length ? '<p class="sub leerer">Alle gemerkten Wörter sind übertragen.</p>' : `<div class="ende">${leserBild({ links: true })}</div>`}
  ${alt.length ? `<section class="block" style="margin-top:22px"><h2>In Daruma Karten</h2>${wartend ? `<p class="klein sub">${mal(wartend, 'Wort wartet', 'Wörter warten')}, bis du Daruma öffnest und ${wartend === 1 ? 'es' : 'sie'} übernimmst.</p>` : ''}<a class="kn hell" href="${DARUMA}">Daruma Karten öffnen</a><div>${alt.map(wortZeile).join('')}</div></section>` : ''}`;
  woerterAn(seite, woerterSeite); if ($('#ueb')) $('#ueb').onclick = async () => { await uebergeben(neu); woerterSeite(); };
}

// ---------- Einstellungen ----------
async function einstellungen() {
  const w = S.wahl, wi = await D.wortInfo().catch(() => null), sp = await navigator.storage?.estimate?.().catch(() => null), da = D.BUECHER.filter((b) => D.dateien(b).length && D.istDa(b)); if (ansicht !== 'optionen') return;
  const kb = da.reduce((n, b) => n + b.kb, 0);
  seite.innerHTML = `<header class="titel"><h1>Optionen</h1></header>
  <section class="block ohne"><h2>Deine Level</h2><p class="klein sub">Aus diesen Leveln schlägt dir die Startseite Bücher vor.</p><div class="teile">${LEVEL.map((l) => `<button class="chip" data-l="${l}" aria-pressed="${w.level.includes(l)}">${nenne(l)}</button>`).join('')}</div></section>
  <section class="block"><h2>Lesen</h2><div class="schalter" style="cursor:default"><span>Schriftgröße<small>Für Bildergeschichten und Aozora-Texte</small></span><span class="zaehler"><button id="kl" aria-label="Kleiner">−</button><b id="gr">${Math.round(w.gross * 100)} %</b><button id="gl" aria-label="Größer">+</button></span></div>
  <button class="schalter" role="switch" id="rb" aria-checked="${w.ruby}"><span>Lesehilfen über Kanji<small>In Tadoku-Büchern sind sie fest gedruckt</small></span><i></i></button></section>
  <section class="block"><h2>Wortdatei</h2><p class="klein">${wi ? `Geladen, Stand ${esc(wi.stand)}: ${wi.buecher} Bücher mit antippbaren Wörtern und ${wi.texte} Aozora-Geschichten.` : 'Noch nicht geladen. Ohne sie kannst du lesen, aber in Tadoku-Büchern keine Wörter antippen.'}</p>${dateiKnopf().replace('auswählen', wi ? 'neu einlesen' : 'auswählen').replace('blau', wi ? 'hell' : 'blau')}</section>
  <section class="block"><h2>Speicher</h2><p class="klein">${da.length ? `${mal(da.length, 'Buch liegt', 'Bücher liegen')} auf dem Gerät (${mb(kb)}).` : 'Kein Buch liegt auf dem Gerät.'}${sp?.quota ? ` Frei für diese App: etwa ${Math.round((sp.quota - sp.usage) / 1e9)} GB.` : ''}</p><p class="klein sub">Gelesene und abgebrochene Bücher werden gelöscht, sobald du sie schließt. Du kannst sie jederzeit neu laden.</p>${da.length ? '<button class="kn hell" id="leeren">Alle Bücher vom Gerät löschen</button>' : ''}</section>
  <section class="block"><h2>Sicherung</h2><p class="klein sub">Lesestand und gemerkte Wörter liegen nur in diesem Browser. Wenn du die Browserdaten löschst oder das Handy wechselst, brauchst du eine Sicherungsdatei.</p><div class="zwei"><button class="kn hell" id="sich">Sichern</button><button class="kn hell" id="wieder">Einspielen</button></div><input type="file" id="sf" accept="application/json,.json" hidden></section>
  <section class="block"><h2>Datenschutz</h2><p class="klein">Lesestand und Wörter verlassen dein Gerät nicht. Die App lädt nur ihre eigenen Dateien; Verbindungen zu anderen Servern sind gesperrt. Es gibt kein Konto, keine Cookies und keine Statistik.</p>
  <details><summary>Quellen und Lizenzen</summary><ul><li>Tadoku-Bücher: <a href="https://tadoku.org/japanese/free-books/">NPO多言語多読</a> (CC BY-NC-ND 4.0), unverändert, mit den Leveln von tadoku.org</li><li>Bildergeschichten: <a href="https://github.com/global-asp/global-asp">Global African Storybook Project</a> (CC BY oder CC BY-NC, steht bei jedem Buch). Lesehilfen ergänzt, Level geschätzt</li><li>Kindergeschichten: <a href="https://www.aozora.gr.jp/">青空文庫</a>, in Japan gemeinfrei. Lesehilfen ergänzt, Level geschätzt</li><li>Bedeutungen: JMdict der <a href="https://www.edrdg.org/">Electronic Dictionary Research and Development Group</a> (CC BY-SA 4.0), über jmdict-simplified</li><li>PDF-Anzeige: PDF.js von Mozilla (Apache 2.0)</li><li>Schriften: Nunito und M PLUS Rounded 1c (SIL OFL)</li></ul></details></section>
  <button class="leise" id="weg" style="color:var(--rot)">Lesestand löschen</button>`;
  for (const x of seite.querySelectorAll('[data-l]')) x.onclick = () => { const l = x.dataset.l, an = !w.level.includes(l); if (!an && w.level.length === 1) { melde('Mindestens ein Level bleibt ausgewählt.'); return; } w.level = LEVEL.filter((y) => (y === l ? an : w.level.includes(y))); x.setAttribute('aria-pressed', an); speichern(); };
  const gr = (d) => () => { w.gross = Math.round(Math.min(1.8, Math.max(0.8, w.gross + d)) * 10) / 10; $('#gr').textContent = `${Math.round(w.gross * 100)} %`; speichern(); }; $('#kl').onclick = gr(-0.1); $('#gl').onclick = gr(0.1);
  $('#rb').onclick = (e) => { w.ruby = !w.ruby; e.currentTarget.setAttribute('aria-checked', w.ruby); rubyAn(); speichern(); };
  dateiAn(einstellungen);
  if ($('#leeren')) $('#leeren').onclick = async () => { if (await frage('Alle Bücher löschen?', 'Deine Seiten und Wörter bleiben gemerkt. Zum Weiterlesen lädt die App die Bücher neu.', 'Löschen', 'rot')) { for (const b of da) await D.buchLoeschen(b); einstellungen(); melde('Der Speicher ist frei.'); } };
  $('#sich').onclick = () => {
    const a = document.createElement('a'), d = new Date(), n = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `daruma-lesen-sicherung-${n}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); melde('Die Sicherung liegt in deinen Downloads.');
  };
  $('#wieder').onclick = () => $('#sf').click();
  $('#sf').onchange = async (e) => { const d = e.target.files[0]; e.target.value = ''; if (!d) return; try { const x = D.pruefen(JSON.parse(await d.text())); if (await frage('Sicherung einspielen?', `Sie enthält ${mal(Object.keys(x.b).length, 'Buch', 'Bücher')} und ${mal(x.w.length, 'gemerktes Wort', 'gemerkte Wörter')}. Dein jetziger Lesestand wird ersetzt.`, 'Einspielen')) { await D.ersetzen(x); rubyAn(); einstellungen(); melde('Sicherung eingespielt.'); } } catch (f) { melde(f instanceof SyntaxError ? 'Das ist keine Sicherung von Daruma Lesen.' : f.message); } };
  $('#weg').onclick = async () => { if (await frage('Lesestand wirklich löschen?', 'Gelesene Bücher, gemerkte Seiten und Wörter gehen verloren. Heruntergeladene Bücher, Wortdatei und Einstellungen bleiben.', 'Alles löschen', 'rot')) { await D.ersetzen({ ...D.leer(), wahl: S.wahl }); gehe('start'); melde('Du fängst wieder bei null an.'); } };
}

// ---------- Rahmen ----------
const ANSICHTEN = { start, regal, woerter: woerterSeite, optionen: einstellungen };
const MENUE = [['start', 'Lesen', SY.buch], ['regal', 'Regal', SY.regal], ['woerter', 'Wörter', SY.liste], ['optionen', 'Optionen', SY.regler]];
const gehe = (a) => { if (location.hash === '#' + a) zeigen(); else { history.pushState({ in: 1 }, '', '#' + a); zeigen(); } };
const neuZeichnen = () => { const y = scrollY; if (ansicht === 'regal') liste(); else if (ANSICHTEN[ansicht]) Promise.resolve(ANSICHTEN[ansicht]()).then(() => scrollTo(0, y)); };
async function zeigen() {
  const h = location.hash.slice(1), [a, id] = h.split('/'), vorher = ansicht; if (blatt.open) blatt.close();
  if (vorher === 'lesen') await verlassen(); else if (ANSICHTEN[vorher]) platz = scrollY;
  if (location.hash.slice(1) !== h) return;
  if (a === 'lesen' && id) { ansicht = 'lesen'; await lesen(id); return; }
  ansicht = ANSICHTEN[a] ? a : 'start'; leiste.hidden = false;
  leiste.innerHTML = MENUE.map(([i, n, s]) => `<a href="#${i}" ${i === ansicht ? 'aria-current="page"' : ''}>${s}${n}</a>`).join('');
  for (const x of leiste.children) x.onclick = (e) => { e.preventDefault(); gehe(x.hash.slice(1)); };
  await ANSICHTEN[ansicht](); scrollTo(0, vorher === 'lesen' ? platz : 0);
}
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  if (await D.auffrischen().catch(() => false)) { if (ansicht !== 'lesen') neuZeichnen(); else L?.leser?.marken(); } else if (ansicht === 'woerter') woerterSeite();
});
addEventListener('popstate', zeigen);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installieren = e; if (ansicht === 'start') start(); });
addEventListener('appinstalled', () => { installieren = null; if (ansicht === 'start') start(); melde('Installiert. Du findest Daruma Lesen auf deinem Startbildschirm.'); });

async function bereitschaft() {
  if (!('serviceWorker' in navigator)) return;
  const hatte = !!navigator.serviceWorker.controller; let neu = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte && !neu) { neu = true; location.reload(); } });
  const r = await navigator.serviceWorker.register('sw.js');
  const anbieten = (w) => melde('Es gibt eine neue Version.', 'Aktualisieren', () => w.postMessage('jetzt'), 0);
  if (r.waiting && hatte) anbieten(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) anbieten(w); }); });
}
try {
  await Promise.all([D.laden().catch((e) => { console.error(e); melde('Dein Lesestand ist in diesem Fenster nicht erreichbar, zum Beispiel im privaten Modus.', null, null, 0); }), D.katalog(), D.lagerLesen(), P.kenntLesen()]);
  rubyAn();
  // Falls die App beim Lesen beendet wurde: fertige Bücher jetzt vom Gerät nehmen.
  for (const b of D.BUECHER) if (S.b[b.id]?.weg && location.hash !== '#lesen/' + b.id) await aufraeumen(b);
  await zeigen(); bereitschaft().catch(console.error);
} catch (e) { console.error(e); seite.innerHTML = '<p class="warte">Die App konnte nicht geladen werden. Prüfe die Verbindung und lade die Seite neu.</p>'; }
