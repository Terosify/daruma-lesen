// Gezeichnetes: Daruma mit Buch, Landschaft und die Symbole der Bedienung.

const strich = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="sy"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g>${extra}</svg>`;
export const SY = {
  zu: strich('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>'),
  haken: strich('<path d="M4.500 12.800l5 5 10-11.300"/>'),
  mehr: strich('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.600"/>'),
  buch: strich('<path d="M12 6.500C10 4.700 7 4.200 3.500 4.500v14c3.500-.300 6.500.200 8.500 2 2-1.800 5-2.300 8.500-2v-14C17 4.200 14 4.700 12 6.500zM12 6.500v14"/>'),
  regal: strich('<rect x="3.500" y="4" width="4.500" height="16" rx="1.200"/><rect x="8" y="4" width="4.500" height="16" rx="1.200"/><path d="M14.300 5.300l3.900-1 3.300 14.700-3.900 1z"/>'),
  liste: strich('<path d="M9 6h11.500M9 12h11.500M9 18h11.500M4 6h.01M4 12h.01M4 18h.01"/>'),
  regler: strich('<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.800"/><circle cx="9" cy="17" r="2.800"/>'),
  laden: strich('<path d="M12 3.500v11M7.500 10.500l4.500 4.500 4.500-4.500M4.500 20h15"/>'),
  karten: strich('<rect x="3" y="6.500" width="12" height="15" rx="2.500"/><path d="M8.500 3.200l9.800 1.700a2.500 2.500 0 0 1 2 2.900l-1.700 9.700"/>'),
  suche: strich('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500l5 5"/>'),
  stift: strich('<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.500a2.100 2.100 0 0 1 0 3L8.500 19z"/>'),
};

/** Der Daruma. Ein Auge malt man beim Vorsatz aus, das zweite, wenn er geschafft ist. */
export function daruma({ links = false, rechts = false, froh = false } = {}) {
  const auge = (x, da) => `<ellipse cx="${x}" cy="92" rx="21" ry="22" fill="#fff" stroke="#2a2326" stroke-width="4"/>` + (da ? `<circle cx="${x}" cy="93" r="11" fill="#1c1719"/><circle cx="${x + 4}" cy="88" r="3.600" fill="#fff"/>` : '');
  return `<g>
  <path d="M100 6C156 6 190 46 192 104c1 34-8 62-24 80-10 11-34 16-68 16s-58-5-68-16C16 166 7 138 8 104 10 46 44 6 100 6z" fill="#d92b3a"/>
  <path d="M168 184c16-18 25-46 24-80-1-37-15-67-40-83 14 22 21 48 20 78-2 48-30 82-78 90-20 3-40 2-58-6 11 12 34 17 64 17 34 0 58-5 68-16z" fill="#b01d30"/>
  <path d="M52 24c-16 12-27 29-31 50" fill="none" stroke="#f0757c" stroke-width="9" stroke-linecap="round"/>
  <path d="M100 46c40-14 68 8 68 46 0 36-26 58-68 58s-68-22-68-58c0-38 28-60 68-46z" fill="#fbe3cf"/>
  <path d="M40 70c10-16 30-20 48-9-12-2-20 1-26 6-8-3-15-2-22 3zM160 70c-10-16-30-20-48-9 12-2 20 1 26 6 8-3 15-2 22 3z" fill="#1c1719"/>
  ${auge(70, links)}${auge(130, rechts)}
  <path d="M94 104q6 7 12 0" fill="none" stroke="#c98c6d" stroke-width="4" stroke-linecap="round"/>
  ${froh ? '<path d="M82 122q18 20 36 0z" fill="#8c1524" stroke="#1c1719" stroke-width="3.500" stroke-linejoin="round"/>' : '<path d="M86 126q14 8 28 0" fill="none" stroke="#1c1719" stroke-width="4.500" stroke-linecap="round"/>'}
  <path d="M44 124c4 10 12 15 22 16M156 124c-4 10-12 15-22 16" fill="none" stroke="#1c1719" stroke-width="6" stroke-linecap="round"/>
  <circle cx="44" cy="112" r="8" fill="#f3a08c" opacity=".7"/><circle cx="156" cy="112" r="8" fill="#f3a08c" opacity=".7"/>
  <g fill="none" stroke="#f6c445" stroke-width="6" stroke-linecap="round"><path d="M22 132c4 24 16 40 34 48M178 132c-4 24-16 40-34 48M80 170c-2 8-7 14-14 18M120 170c2 8 7 14 14 18M100 164v24"/><path d="M86 176h28"/></g></g>`;
}
export const darumaBild = (o) => `<svg viewBox="0 0 200 206" class="daruma" aria-hidden="true">${daruma(o)}</svg>`;


/** Aufgeschlagenes Buch, im Feld 200 × 90. */
const buch = `<g stroke-linejoin="round"><path d="M100 22C76 6 42 4 10 10v62c32-6 66-4 90 12 24-16 58-18 90-12V10C158 4 124 6 100 22z" fill="#fff" stroke="#2a2326" stroke-width="5"/><path d="M100 22v62" stroke="#2a2326" stroke-width="5"/>
  <path d="M26 26c18-2 38 0 56 8M26 40c18-2 38 0 56 8M26 54c18-2 38 0 56 8M174 26c-18-2-38 0-56 8M174 40c-18-2-38 0-56 8M174 54c-18-2-38 0-56 8" fill="none" stroke="#9aa6ae" stroke-width="4.500" stroke-linecap="round"/></g>`;
/** Daruma, der liest. */
export const leserBild = (o) => `<svg viewBox="0 0 200 222" class="daruma" aria-hidden="true">${daruma(o)}<g transform="translate(20 138) scale(.8)">${buch}</g></svg>`;

/** Landschaft für die Startseite; Farben kommen aus dem Stil, damit es nachts Nacht ist. */
export const landschaft = (o) => `<svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" class="szene" aria-hidden="true">
<defs><linearGradient id="hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="h1"/><stop offset="1" class="h2"/></linearGradient>
<linearGradient id="fu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="f1"/><stop offset="1" class="f2"/></linearGradient>
<clipPath id="fc"><path d="M60 262C145 210 195 90 240 58q14-8 28 0 12 6 24 0 14-8 28 0c45 32 95 152 180 204z"/></clipPath></defs>
<rect width="800" height="340" fill="url(#hi)"/><circle cx="600" cy="92" r="46" class="sonne"/>
<g class="wolke"><path d="M560 168a16 16 0 0 1 18-16 24 24 0 0 1 45-5 20 20 0 0 1 31 16 13 13 0 0 1-3 26H574a11 11 0 0 1-14-21z"/></g>
<g clip-path="url(#fc)"><rect x="50" y="40" width="460" height="230" fill="url(#fu)"/><path d="M280 40c60 40 130 150 240 230H350c-20-70-30-140-70-230z" class="fs"/>
<path d="M190 40h180v84l-22-16-18 30-24-24-22 34-24-32-20 20-18-26-32 22z" class="schnee"/></g>
<path d="M0 240c70-40 150-44 230-14s170 34 260 4 210-36 310 6v110H0z" class="w1"/><path d="M0 282c110-34 210-20 320-2s250 10 480-22v92H0z" class="w2"/>
<ellipse cx="400" cy="322" rx="98" ry="12" class="schatten"/><svg x="302" y="108" width="196" height="218" viewBox="0 0 200 222">${daruma(o)}<g transform="translate(20 138) scale(.8)">${buch}</g></svg>
<g><path d="M810 20C710 6 610 14 524 50M640 20c-14-12-30-16-48-16" fill="none" class="ast" stroke-width="8" stroke-linecap="round"/>
<g class="bluete">${[[750, 16], [700, 12], [650, 18], [606, 8], [584, 32], [528, 50], [556, 38]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${1 + (i % 3) * 0.22}) rotate(${i * 27})">${[0, 72, 144, 216, 288].map((w) => `<ellipse cx="0" cy="-8" rx="6" ry="8" transform="rotate(${w})"/>`).join('')}<circle r="3.500" class="mitte"/></g>`).join('')}</g></g>
</svg>`;

/** Umschlag für Texte ohne Bild: Titel senkrecht auf farbigem Papier. */
export const textUmschlag = (b, esc) => { let h = 0; for (const c of b.id) h = (h * 31 + c.charCodeAt(0)) % 360; return `<span class="papier" lang="ja" style="--h:${h}"><b>${esc(b.titel)}</b><i>${esc((b.wer[0] ?? '').replace(/^.*：/, ''))}</i></span>`; };
