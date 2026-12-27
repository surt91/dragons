/**
 * Messungen der Oberflächenprüfung in der Seite (übernommen aus dem früheren `werkzeuge/oberflaeche.mjs`):
 *
 * - D, Lineatur: Keine Linie (waagrechter Rand bis 3 px, z. B. Zeilenlinien von Listen, Tabellen, Kopf und Fuß) läuft
 *   durch Schrift. Gemessen wird jede Linie gegen die Zeilenkästen aller Texte, die nicht im Element der Linie selbst
 *   stehen; dazu darf es keine wiederholte Lineatur als Hintergrundbild geben.
 * - E, Mauszeiger: Jedes sichtbare Element der Fensterschicht und der Leiste hat einen Zeiger im Stil (`cursor` mit
 *   `url(…)`), auch gesperrte Knöpfe und Textfelder. Kein Systemzeiger.
 * - Bühne: Bedienelemente ganz sichtbar und nicht überdeckt, Schiebepfeile nur in Panoramen.
 * - Bücher und Fensterkörper: nichts über den Falz, nichts seitlich abgeschnitten, hängender Einzug, keine halb
 *   angeschnittene Zeile an der Unterkante, keine halb leere Sicht.
 * - Knopffarben: höchstens ein roter Knopf (Haupthandlung) je Fenster, auch außerhalb des Sichtfelds; die Knöpfe im
 *   Minispiel selbst zählen nicht.
 * - Kontrast: Lage, Farbe und Deckkraft jeder sichtbaren Textzeile; `kontrast.ts` rechnet daraus mit einem Bild des
 *   Grundes ohne Schrift (`OHNE_TEXT`) den Kontrast nach WCAG.
 *
 * Die Messung greift noch über einzelne Stilklassen des Buchaufbaus zu; offen in
 * `design/beobachtungen/technik-und-pflege.md`.
 */

/** Im Fenster der Seite: Linien gegen Schrift, Zeiger, Textzeilen. */
export const PRUEFEN = `(() => {
  const bereich = [document.querySelector('[data-fensterschicht]'), document.querySelector('[data-leiste]')].filter(Boolean);
  const sichtbar = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }); };
  // absolut gesetzt mit Bezug außerhalb des Scrollbereichs k (z. B. das Daumenregister am Seitenrand): wird von ihm
  // weder beschnitten noch gescrollt
  const ausserhalb = (el, k) => { for (let a = el; a && a !== k; a = a.parentElement) { const pos = getComputedStyle(a).position; if ((pos === 'absolute' || pos === 'fixed') && !(a.offsetParent && k.contains(a.offsetParent))) return true; } return false; };
  const pfad = (el) => { const t = []; for (let a = el; a && t.length < 4 && a !== document.body; a = a.parentElement) t.unshift(a.tagName.toLowerCase() + (a.classList.length ? '.' + [...a.classList].slice(0, 2).join('.') : '')); return t.join(' > '); };
  // Textzeilen
  const texte = [];
  for (const wurzel of bereich) {
    const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('.unsichtbar, script, style, svg') || !sichtbar(el)) continue;
      let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const c = a.getBoundingClientRect(); clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) }; }
      }
      let alpha = 1;
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); alpha *= +s.opacity; const m = /opacity\\(([\\d.]+)\\)/.exec(s.filter); if (m) alpha *= +m[1]; }
      const cs = getComputedStyle(el);
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        const l = Math.max(q.left, clip.l), o = Math.max(q.top, clip.t), re = Math.min(q.right, clip.r), u = Math.min(q.bottom, clip.b);
        if (re - l < 3 || u - o < 0.8 * q.height || q.height < 6) continue;
        const hit = document.elementFromPoint((l + re) / 2, (o + u) / 2);
        const oben = !!hit && (hit === el || el.contains(hit) || hit.contains(el));
        texte.push({ text: n.data.trim().slice(0, 50), x: l, y: o, b: re - l, h: u - o, farbe: cs.color, alpha, groesse: parseFloat(cs.fontSize), gewicht: +cs.fontWeight, gesperrt: !!el.closest(':disabled, [aria-disabled="true"]'), oben, el: pfad(el), _el: el });
      }
    }
  }
  // Linien: waagrechte Ränder bis 3 px mit sichtbarer Farbe, ohne Rahmenbild
  const linien = [];
  const lineatur = [];
  for (const wurzel of bereich) for (const el of [wurzel, ...wurzel.querySelectorAll('*')]) {
    if (!sichtbar(el)) continue;
    const s = getComputedStyle(el);
    // waagrechte Lineatur als Hintergrund: wiederholter Verlauf von oben nach unten (Schraffuren laufen schräg)
    for (const m of s.backgroundImage.matchAll(/repeating-linear-gradient\\(([^,]+),/g)) {
      if (/^(rgb|#|to bottom|to top|180deg|0deg|transparent)/.test(m[1].trim())) lineatur.push(pfad(el));
    }
    if (s.borderImageSource !== 'none') continue;
    if (parseFloat(s.borderTopLeftRadius) > 4) continue;
    const r = el.getBoundingClientRect();
    // sichtbarer Ausschnitt (scrollende Vorfahren): verdeckte Linien zählen nicht
    let clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const sa = getComputedStyle(a);
      if (sa.overflowX !== 'visible' || sa.overflowY !== 'visible') { const c = a.getBoundingClientRect(); clip = { l: Math.max(clip.l, c.left), t: Math.max(clip.t, c.top), r: Math.min(clip.r, c.right), b: Math.min(clip.b, c.bottom) }; }
    }
    for (const seite of ['Top', 'Bottom']) {
      const breite = parseFloat(s['border' + seite + 'Width']);
      const farbe = s['border' + seite + 'Color'];
      if (!(breite > 0 && breite <= 3.5) || s['border' + seite + 'Style'] === 'none' || /, 0\\)$|transparent/.test(farbe)) continue;
      const y0 = seite === 'Top' ? r.top : r.bottom - breite;
      if (y0 + breite <= clip.t || y0 >= clip.b) continue;
      linien.push({ el, x0: Math.max(r.left, clip.l), x1: Math.min(r.right, clip.r), y0, y1: y0 + breite, pfad: pfad(el) });
    }
  }
  // Stehender Kopf (position: sticky) mit deckendem Grund, in dem der Text steht: Was darunter durchscrollt, ist verdeckt
  const stehenderKopf = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.position === 'sticky' && /^rgb\\(/.test(s.backgroundColor)) return a;
    }
    return null;
  };
  const verstoesse = [];
  for (const t of texte) {
    if (!t.oben) continue;
    const kopf = stehenderKopf(t._el);
    for (const li of linien) {
      if (li.el.contains(t._el)) continue;
      const waag = Math.min(li.x1, t.x + t.b) - Math.max(li.x0, t.x);
      const senk = Math.min(li.y1, t.y + t.h - 2) - Math.max(li.y0, t.y + 2);
      if (!(waag > 2 && senk > 0)) continue;
      if (kopf && !kopf.contains(li.el) && kopf.contains(document.elementFromPoint(Math.max(li.x0, t.x) + waag / 2, (li.y0 + li.y1) / 2))) continue;
      verstoesse.push({ text: t.text, textPfad: t.el, linie: li.pfad, y: Math.round(li.y0) });
    }
  }
  // Mauszeiger
  const zeiger = [];
  for (const wurzel of bereich) for (const el of [wurzel, ...wurzel.querySelectorAll('*')]) {
    if (!sichtbar(el) || el.closest('svg') && el.tagName !== 'svg') continue;
    const c = getComputedStyle(el).cursor;
    if (!c.includes('url(')) zeiger.push({ el: pfad(el), cursor: c });
  }
  // Bedienelemente auf der Bühne ganz im sichtbaren Bereich (der Beschnitt betrifft nur das Raumbild)
  const flaeche = document.querySelector('[data-buehnenflaeche]')?.getBoundingClientRect();
  const verdeckt = [];
  if (flaeche) {
    for (const el of document.querySelectorAll('[data-buehne-titel], [data-buehne-platzhalter], [data-buehne-schild], [data-buehne-pfeil]:not([data-ende]), [data-buehne-hotspots] button')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const waagrechtImBild = r.right > flaeche.left && r.left < flaeche.right;
      if (el.matches('[data-buehne-hotspots] button')) {
        // Hotspots: mindestens die Hälfte der Höhe sichtbar (waagrecht dürfen Panoramen scrollen)
        const h = Math.min(r.bottom, flaeche.bottom) - Math.max(r.top, flaeche.top);
        if (waagrechtImBild && h < 0.5 * r.height) verdeckt.push({ el: pfad(el), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        continue;
      }
      const senkrecht = r.top >= flaeche.top - 1 && r.bottom <= flaeche.bottom + 1;
      const waagrecht = r.left >= flaeche.left - 1 && r.right <= flaeche.right + 1;
      // Namensschilder: senkrecht immer ganz; waagrecht dürfen sie in Panoramen aus dem Blick scrollen
      if (el.matches('[data-buehne-schild]') ? waagrechtImBild && !senkrecht : !(senkrecht && waagrecht)) {
        verdeckt.push({ el: pfad(el) + (el.textContent?.trim() ? ' „' + el.textContent.trim().slice(0, 40) + '“' : ''), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      }
    }
  }
  // Folgezeilen eines Eintrags beginnen nicht links der ersten Textzeile (hängender Einzug bei Datum-/Wert-Spalten):
  // Hat die erste Zeile eine Spaltenlücke (> 1,2 em), stehen alle weiteren Zeilen bündig mit dem Text danach.
  const einzug = [];
  // Nur echter Fließtext: Blockbehälter, deren Text über reine Inline-Elemente erreichbar ist. Flex- und Grid-Zeilen
  // (Name links, Wert rechts, Beschreibung darunter) sind getrennte Zellen und gehören nicht dazu.
  const FLUSS = new Set(['block', 'list-item', 'table-cell', 'flow-root']);
  const inline = (e) => { const d = getComputedStyle(e).display; return d.startsWith('inline') || d === 'contents'; };
  for (const el of document.querySelectorAll('[data-fensterschicht] *')) {
    if (!FLUSS.has(getComputedStyle(el).display) || !el.checkVisibility({ visibilityProperty: true })) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const rects = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || n.parentElement?.closest('.unsichtbar')) continue;
      let weg = n.parentElement, fliesst = true;
      while (weg && weg !== el) { if (!inline(weg)) { fliesst = false; break; } weg = weg.parentElement; }
      if (!fliesst) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 1) rects.push(q);
    }
    // ein gewollter Zeilenumbruch (<br>, Name oben, Beschreibung darunter) ist kein Umbruch des Fließtexts
    if ([...el.querySelectorAll('br')].some((br) => { let a = br.parentElement; while (a && a !== el && inline(a)) a = a.parentElement; return a === el; })) continue;
    // Bildchen, Knöpfe und Kästchen im Fluss (Piktogramme, Info-Zeichen, Abzeichen wie „selten“) füllen ihre Lücke
    const kaestchen = (e) => ['inline-block', 'inline-flex', 'inline-grid'].includes(getComputedStyle(e).display);
    for (const e of [...el.querySelectorAll('svg, img, canvas, button, input, select')].concat([...el.querySelectorAll('*')].filter(kaestchen))) {
      let a = e.parentElement; while (a && a !== el && inline(a)) a = a.parentElement;
      if (a === el) { const q = e.getBoundingClientRect(); if (q.width > 1) rects.push(q); }
    }
    if (rects.length < 3) continue;
    // Zeilen nach der senkrechten Mitte bilden (Bildchen sitzen höher oder tiefer als die Schrift)
    const mitte = (q) => (q.top + q.bottom) / 2;
    rects.sort((a, b) => mitte(a) - mitte(b) || a.left - b.left);
    const zeilen = [];
    for (const q of rects) {
      const z = zeilen.at(-1);
      if (z && Math.abs(mitte(q) - z.mitte) < fs * 0.6) z.teile.push(q);
      else zeilen.push({ mitte: mitte(q), teile: [q] });
    }
    if (zeilen.length < 2) continue;
    const erste = zeilen[0].teile.sort((a, b) => a.left - b.left);
    let rand = null;
    // Lücke gegen den rechten Rand alles Bisherigen: Das Zeichen in einem Info-Knopf beginnt links von dessen rechtem
    // Rand und täuschte sonst hinter jedem Knopf eine Spaltenlücke vor (Abzeichen „selten“ mit Info-Zeichen).
    let rechts = erste[0].right;
    for (let i = 1; i < erste.length; i++) {
      if (erste[i].left - rechts > fs * 1.2) rand = erste[i].left;
      rechts = Math.max(rechts, erste[i].right);
    }
    if (rand === null) continue;
    for (const z of zeilen.slice(1)) {
      const links = Math.min(...z.teile.map((q) => q.left));
      if (links < rand - 3) { einzug.push({ el: pfad(el) + ' „' + el.textContent.trim().slice(0, 40) + '“', einzug: Math.round(rand), zeile: Math.round(links) }); break; }
    }
  }
  // Scrollbereiche der Fenster (Fensterkörper, einzeln scrollende Buchseite: Haken data-schnitt, schnittkante.ts) und
  // ihre Sicht: Im Buch und bei Spalten endet sie je Spalte an der Oberkante ihrer Abdeckung, sonst an der Innenkante
  // des Bereichs
  const bereiche = [...document.querySelectorAll('[data-fensterschicht] [data-schnitt]')].filter((k) => getComputedStyle(k).overflowY !== 'hidden').map((k) => {
    const kr = k.getBoundingClientRect();
    const oben = kr.top + k.clientTop, unten = oben + k.clientHeight, mitte = kr.left + k.clientLeft + k.clientWidth / 2;
    const buch = k.dataset.schnitt === 'buch';
    const deckel = [...k.querySelectorAll(':scope > [data-schnittabdeckung] > *')].map((d) => d.getBoundingClientRect()).filter((d) => d.height >= 1);
    const kanteVon = (q) => { const x = (q.left + q.right) / 2; return deckel.find((d) => x >= d.left && x < d.right)?.top ?? unten; };
    const seiteVon = (q) => (!buch || (q.left + q.right) / 2 < mitte ? 'links' : 'rechts');
    // Höhe, die der Bereich ohne Schnitt hätte (der Außenabstand unten kürzt eine Spalte bis zur Schnittkante)
    const raum = k.clientHeight + (parseFloat(k.style.marginBottom) || 0);
    return { k, kr, oben, unten, buch, seiteVon, kanteVon, raum, weiter: k.scrollTop + k.clientHeight < k.scrollHeight - 2 };
  });
  // Keine halb angeschnittene Zeile am unteren Rand der Sicht: Textzeilen und kleine Einheiten (bis drei Zeilen hoch:
  // Porträts, Abzeichen, Knöpfe) enden nie an der Kante. Höhere Bilder und Karten dürfen angeschnitten sein, wenn
  // „weiter unten“ darauf hinweist – so wie schnittkante.ts im Notfall schneidet (sonst bliebe bei hohen Karten zweier
  // Seiten kaum etwas stehen). Läuft der Inhalt weiter, muss der Hinweis zu sehen sein.
  const angeschnitten = [];
  for (const { k, kanteVon, weiter } of bereiche) {
    if (k.scrollHeight > k.clientHeight + 2 && weiter && !k.parentElement?.querySelector(':scope > [data-mehr-hinweis="sichtbar"]')) {
      angeschnitten.push({ el: pfad(k) + ' (läuft weiter ohne Hinweis)', kante: Math.round(kanteVon({ left: 0, right: 0 })), zeile: null });
    }
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      // unsichtbare Namen (nur für Bildschirmleser) und das Daumenregister neben dem Körper zählen nicht
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true }) || n.parentElement.closest('.unsichtbar') || ausserhalb(n.parentElement, k)) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const z = [...r.getClientRects()].find((q) => { const unten = kanteVon(q); const luft = Math.max(2, q.height / 8 + 1); return q.width > 1 && q.top < unten - luft && q.bottom > unten + luft; });
      if (z) { angeschnitten.push({ el: pfad(n.parentElement) + ' „' + n.data.trim().slice(0, 40) + '“', kante: Math.round(kanteVon(z)), zeile: Math.round(z.top) }); break; }
    }
    const klein = 3 * parseFloat(getComputedStyle(k).fontSize);
    for (const b of k.querySelectorAll('img, canvas, svg, .drachenbild, button, select, input')) {
      const q = b.getBoundingClientRect(); const unten = kanteVon(q);
      if (q.height > 1 && q.height <= klein && b.checkVisibility() && !ausserhalb(b, k) && q.top < unten - 2 && q.bottom > unten + 2) { angeschnitten.push({ el: pfad(b) + ' (Bild oder Knopf)', kante: Math.round(unten), zeile: Math.round(q.top) }); break; }
    }
  }
  // Sicht mehr als zur Hälfte leer, obwohl Inhalt folgt (Zuchtbuch mit großer Schrift zeigte fast leere Seiten): je
  // Seite des Buchs bzw. für die Spalte, gemessen gegen die Höhe, die der Bereich ohne Schnitt hätte. Im Buch zählt
  // auch, wenn die eine Seite kurz bleibt, während der Inhalt in Spalten drüben weiterläuft.
  const halbleer = [];
  for (const { k, kr, oben, buch, seiteVon, kanteVon, raum, weiter } of bereiche) {
    const seite = { links: { unten: oben, weiter: false }, rechts: { unten: oben, weiter: false } };
    const clipVon = (el) => { for (let a = el; a; a = a.parentElement) { if (a === k || /auto|scroll|hidden/.test(getComputedStyle(a).overflowY)) { const r = a.getBoundingClientRect(); return { oben: r.top + a.clientTop, unten: r.top + a.clientTop + a.clientHeight }; } } return { oben, unten }; };
    const zaehle = (q, el) => {
      const x = (q.left + q.right) / 2;
      if (q.width < 1 || q.height < 1 || x < kr.left || x > kr.right) return;
      const name = seiteVon(q), s = seite[name], c = clipVon(el);
      const sicht = Math.min(c.unten, kanteVon(q));
      if (q.top >= sicht - 2) s.weiter = true;
      else if (q.bottom > c.oben) s.unten = Math.max(s.unten, Math.min(q.bottom, sicht));
    };
    const w = document.createTreeWalker(k, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true }) || n.parentElement.closest('.unsichtbar') || ausserhalb(n.parentElement, k)) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) zaehle(q, n.parentElement);
    }
    for (const b of k.querySelectorAll('img, canvas, .drachenbild, select, input')) if (b.checkVisibility()) zaehle(b.getBoundingClientRect(), b);
    // Fließt der Inhalt in Spalten von links nach rechts, hätte die kurze Seite Platz für das, was drüben weiterläuft;
    // stehen eigene Seiten nebeneinander (.seiten, .zwei-spalten), zählt nur, ob die kurze Seite selbst weiterliefe
    const inhalt = k.querySelector(':scope > [data-fensterinhalt]');
    const fluss = buch && inhalt && getComputedStyle(inhalt).columnCount !== 'auto' && !inhalt.querySelector(':scope > :is(.seiten, .zwei-spalten)');
    for (const [hier, dort] of buch ? [['links', 'rechts'], ['rechts', 'links']] : [['links', null]]) {
      const gefuellt = (seite[hier].unten - oben) / raum;
      const folgt = seite[hier].weiter || (fluss && seite[dort].weiter);
      if (gefuellt < 0.5 && weiter && folgt) halbleer.push({ el: pfad(k.closest('[data-fensterart]') ?? k) + ': ' + (buch ? 'Seite ' + hier : 'Sicht') + ' nur zu ' + Math.round(gefuellt * 100) + ' % gefüllt, ' + (seite[hier].weiter ? 'der Inhalt läuft weiter' : dort + ' geht es weiter') });
    }
  }
  // Schiebepfeile nur in Panoramen (Kern breiter als 1600); Räume ohne Panorama stehen mittig
  const welt = document.querySelector('[data-buehne] [data-buehne-welt]');
  const weltBreite = welt ? parseFloat(welt.style.width) : 0;
  const pfeile = [...document.querySelectorAll('[data-buehne] [data-buehne-pfeil]')].length;
  const pfeilFehler = weltBreite && weltBreite <= 1600 && pfeile ? [{ el: 'Schiebepfeile ohne Panorama', breite: weltBreite }] : [];
  // Bedienelemente der Bühne überdecken sich nicht (Raumtitel, Namensschilder, Rosetten, Beschriftungen, Pfeilspitzen)
  const ueberdeckt = [];
  if (flaeche) {
    const teile = [...document.querySelectorAll('[data-buehne] :is([data-buehne-titel], [data-buehne-schild], [data-buehne-rosetten], [data-buehne-beschriftung], [data-buehne-platzhalter])')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.right > flaeche.left && r.left < flaeche.right);
    for (const p of document.querySelectorAll('[data-buehne] [data-buehne-pfeil]:not([data-ende])')) {
      const r = p.getBoundingClientRect(), m = (r.top + r.bottom) / 2, s = r.height / ((r.bottom - r.top) || 1);
      teile.push({ el: p, r: { left: r.left, right: r.right, top: m - 30, bottom: m + 30 } });
    }
    for (let i = 0; i < teile.length; i++) for (let j = i + 1; j < teile.length; j++) {
      const a = teile[i], c = teile[j];
      if (a.el.contains(c.el) || c.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left);
      const h = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
      if (w > 2 && h > 2) ueberdeckt.push({ a: pfad(a.el) + ' „' + (a.el.textContent ?? '').trim().slice(0, 30) + '“', b: pfad(c.el) + ' „' + (c.el.textContent ?? '').trim().slice(0, 30) + '“' });
    }
  }
  // Buch: kein Inhaltskasten schneidet die Mittellinie (Falz) zwischen den beiden Seiten
  const falz = [];
  for (const buch of document.querySelectorAll('[data-fensterart="buch"]')) {
    const inhalt = buch.querySelector('[data-fensterinhalt]');
    if (!inhalt) continue;
    const ri = inhalt.getBoundingClientRect();
    const mitte = (ri.left + ri.right) / 2;
    const struktur = '[data-fensterart], [data-schnitt], [data-fensterinhalt], [data-schnittabdeckung], [data-schnittabdeckung] > *, .fenster-kopf, .fenster-fuss, .seiten, .zwei-spalten';
    const kaesten = [];
    for (const el of buch.querySelectorAll('*')) {
      if (el.matches(struktur) || !el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(el);
      const sichtbar = /^(img|svg|canvas|input|button|select|textarea|hr|table|video)$/i.test(el.tagName)
        || (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor)) || s.backgroundImage !== 'none'
        || ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none' && !/, 0\\)$|transparent/.test(s['border' + k + 'Color']))
        || s.boxShadow !== 'none';
      if (sichtbar) for (const r of el.getClientRects()) kaesten.push({ el, r });
    }
    const w = document.createTreeWalker(buch, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || !n.parentElement?.checkVisibility({ visibilityProperty: true })) continue;
      if (n.parentElement.closest('.unsichtbar')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) kaesten.push({ el: n.parentElement, r: q, text: n.data.trim().slice(0, 30) });
    }
    for (const { el, r, text } of kaesten) {
      if (r.width < 1 || r.height < 1) continue;
      if (r.left < mitte - 0.5 && r.right > mitte + 0.5) falz.push({ el: pfad(el) + (text ? ' „' + text + '“' : ''), r: [r.left, r.top, r.right, r.bottom].map(Math.round), mitte: Math.round(mitte) });
    }
  }
  // Rahmen, Schatten und Fokusringe werden vom Fensterkörper (Scrollbereich) nicht seitlich abgeschnitten
  // Füllt eine Spielbühne den Bildschirm (ADR 0058), reichen sie und ihre Bänder gewollt von Rand zu Rand (der Fokusring
  // liegt innen); was darin steht, wird gemessen wie sonst
  const abgeschnitten = [];
  for (const k of document.querySelectorAll('[data-fensterart] > [data-schnitt]')) {
    const kr = k.getBoundingClientRect();
    const links = kr.left + k.clientLeft, rechts = links + k.clientWidth;
    for (const el of k.querySelectorAll('*')) {
      if (!el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(el);
      let extra = 0;
      // Fokusring (3 px, Abstand bis 3 px) an allem, was den Fokus bekommen kann
      if (el.matches('button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')) extra = Math.max(extra, 6);
      for (const sch of s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\\))/)) {
        if (/inset/.test(sch)) continue;
        const z = (sch.replace(/rgba?\\([^)]*\\)/, '').match(/-?[\\d.]+px/g) ?? []).map(parseFloat);
        extra = Math.max(extra, Math.abs(z[0] ?? 0) + (z[2] ?? 0) / 2 + (z[3] ?? 0));
      }
      const rand = ['Left', 'Right'].some((x) => parseFloat(s['border' + x + 'Width']) > 0 && s['border' + x + 'Style'] !== 'none');
      if (!extra && !rand) continue;
      if (ausserhalb(el, k)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || r.right < links || r.left > rechts) continue;
      if (k.closest('[data-fuellend]') && r.left <= links && r.right >= rechts) continue;
      if (r.left - extra < links - 0.5 || r.right + extra > rechts + 0.5) {
        abgeschnitten.push({ el: pfad(el), r: [r.left, r.top, r.right, r.bottom].map(Math.round), extra: Math.round(extra), koerper: [Math.round(links), Math.round(rechts)] });
      }
    }
  }
  // Rot ist die Haupthandlung: höchstens ein Knopf je Fenster trägt das rote Etikett (stil/bausteine.css)
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.borderImageSource = 'var(--etikett-rot)';
  // Der Pfad in der Variable gilt je Stildatei anders; verglichen wird deshalb der Dateiname
  const etikett = (el) => /([^/"]+)"?\\)$/.exec(getComputedStyle(el).borderImageSource)?.[1];
  const rot = etikett(probe);
  probe.remove();
  const mehrfachRot = [];
  if (!rot) mehrfachRot.push({ el: 'Stilvariable --etikett-rot fehlt' });
  for (const f of document.querySelectorAll('[data-fensterart]')) {
    const rote = [...f.querySelectorAll('button, a[href]')].filter((b) => !b.closest('[data-minispiel]') && sichtbar(b) && etikett(b) === rot);
    if (rote.length > 1) mehrfachRot.push({ el: pfad(f) + ': ' + rote.map((b) => '„' + b.textContent.trim().replace(/\\s+/g, ' ') + '“').join(', ') });
  }
  const fenster = [...document.querySelectorAll('[data-fensterart]')].map((f) => { const k = f.querySelector(':scope > [data-schnitt]'); const r = f.getBoundingClientRect(); return { klasse: f.className, breite: Math.round(r.width), hoehe: Math.round(r.height), koerper: k ? { sichtbar: k.clientHeight, inhalt: k.scrollHeight } : null }; });
  return { texte: texte.filter((t) => t.oben).map(({ _el, oben, ...t }) => t), linien: linien.length, lineatur, verstoesse, zeiger, verdeckt, ueberdeckt, falz, abgeschnitten, pfeilFehler, einzug, angeschnitten, halbleer, mehrfachRot, fenster, titel: document.querySelector('[data-fenstertitel]')?.textContent?.trim() ?? null };
})()`;

export const OHNE_TEXT = `(() => { const s = document.createElement('style'); s.id = 'ohne-text'; s.textContent = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}'; document.head.append(s); })()`;
export const MIT_TEXT = `document.getElementById('ohne-text')?.remove()`;
