/**
 * Durchspiel-Test im echten Browser (headless Chromium über CDP, echte Maus- und Tastaturereignisse): ein ganzes
 * erstes Spieljahr über die Oberfläche.
 *
 * Neues Spiel → Einstieg → Plan der Jahreszeit (ändern, bestätigen) → Übersicht (Hover, Statuszeile) → Stall →
 * Boxansicht → Bruthaus (Brutpflege am Ei: besonderer Tag) → „Weiter“ über alle Halte bis ins zweite Jahr: Festtage am
 * Anschlagbrett (je ein selbst geführter Start – einmal das echte Minispiel im Testmodus, sonst im Assistenzmodus – und
 * einer vom Personal, Ergebnisfenster), Schlupf mit Namensgebung, Kinderstube, Plan zu jeder Jahreszeit, Rückfrage vor
 * „Weiter“, „Nur eine Woche“, besondere Tage jeder Art (Ausflug mit Szene und Wahl, Technik üben, Schauvorbereitung,
 * Brutpflege), Bindungsmoment (falls einer entsteht), Standardtafel, Jahreswertung → Tastatur (Tab, H, Esc, B). Im
 * Einstieg die Info-Zeichen mit Maus und Tastatur und das Handbuch (Verweis im Erklärzettel, Taste B, Regal im Kontor).
 *
 * Danach der Zucht-Durchlauf (ADR 0012) im Vorführstand `zucht` (fest aus dem Seed): Verbandshaus → Deckkatalog →
 * Verpaarung mit einem Deckrüden → Vergleich der neuen Eier (ein Ei selbst ausbrüten, eines an einen Halter) →
 * Paarungsbuch mit Nachwuchs-Vorschau → Schlupfbrief mit Bild → ins Zuchtbuch → Zuchtbuch (Tier wählen,
 * Verwandtschaft) → Farbschläge; im Vorführstand `erwachsen` die Kinderstube (Jungtier im Bruthaus anklicken,
 * „vermitteln“); zuletzt im eigenen Spiel einen vorbereiteten Spielstand laden (Menü), einmal „Weiter“ und die
 * archivierte Rangliste eines alten Festtags ansehen. Zuletzt im Vorführstand `zielschiessen` ein Start im Zielschießen
 * (drittes Plakat, Minispiel im Testmodus, Ergebnis). Am Ende: keine Fehler in der Browser-Konsole.
 *
 * Der Ablauf hängt am Seed, nicht an der Uhr: Das eigene Spiel beginnt mit `?seed=<SEED>`, gewartet wird auf Zustände
 * (Haken `data-raum`, `data-fenster`, `data-woche`, `data-beschaeftigt` am Spiel, `data-bereit` an der Bühne,
 * `data-fenstertitel`), nicht auf feste Zeiten. Feste Pausen bleiben nur, wo die App selbst eine Verzögerung hat
 * (Erklärzettel beim Zeigen). Zwei Läufe mit demselben Seed liefern dieselben Zähler.
 *
 * Aufruf (im Wurzelverzeichnis, nach `npm run -w packages/app build`):
 *   node packages/app/werkzeuge/durchspielen.mjs [--fotos | --foto <name>] [--nur-zucht]
 * Mit `--fotos` landen die Aufnahmen der neuen Fenster in packages/app/screenshots/durchspiel/30-…, 70-… und 88-… (und
 * durchspiel-*.jpg); `--foto <name>` nimmt nur die eine Aufnahme dieses Namens auf.
 * Umgebung: AUSGABE (gebaute App, Standard packages/app/dist), PORT (Vorschau, Standard 4191), CDP_PORT (Browser,
 * Standard 9334), SEED (des eigenen Spiels, Standard 2611), FOTO_ZIEL (Ordner der Aufnahmen), GRAFIK (siehe cdp.mjs).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteBrowser, starteVite } from './cdp.mjs';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const fotos = process.argv.includes('--fotos');
/** `--foto <name>`: nur diese eine Aufnahme (z. B. `88-ergebnis-rangliste-archiviert`), die übrigen bleiben unberührt. */
const einzelFoto = process.argv.includes('--foto') ? process.argv[process.argv.indexOf('--foto') + 1] : null;
/** Nur den Zucht-Durchlauf (schneller, zum Prüfen der Zucht-Fenster). */
const nurZucht = process.argv.includes('--nur-zucht');
const port = Number(process.env.PORT ?? 4191);
const seed = Number(process.env.SEED ?? 2611);
const fotoZiel = process.env.FOTO_ZIEL ?? join(app, 'screenshots', 'durchspiel');
const beginn = Date.now();
const server = await starteVite({ port, cwd: app, argumente: ['preview', ...(process.env.AUSGABE ? ['--outDir', process.env.AUSGABE] : [])] });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

const b = await starteBrowser({ port: Number(process.env.CDP_PORT ?? 9334) });
console.log(`     Grafik: ${b.grafik} (WebGL: ${b.renderer ?? 'keins'}), Seed ${seed}`);
// Meldungen verschwinden nach sechs Sekunden; ein Beobachter merkt sich jede, damit langsame Läufe sie nicht verpassen
await b.sende('Page.addScriptToEvaluateOnNewDocument', { source: `window.__meldungen = []; new MutationObserver(() => {
  for (const m of document.querySelectorAll('[aria-live] [role=status], [aria-live] [role=alert]')) {
    const t = m.textContent.trim();
    if (!m.__gesehen) { m.__gesehen = true; window.__meldungen.push(t); }
  }
}).observe(document, { childList: true, subtree: true });` });
let fehler = 0;
function pruefe(bedingung, text) {
  console.log(`${bedingung ? 'ok  ' : 'FEHL'} ${text}`);
  if (!bedingung) fehler++;
}
const status = () => b.auswerten(`document.querySelector('[data-statuszeile]')?.textContent.trim() ?? ''`);
const hash = () => b.auswerten('location.hash');
const fensterTitel = () => b.auswerten(`document.querySelector('[data-fensterschicht] [data-fenstertitel]')?.textContent.trim() ?? null`);
const fensterText = () => b.auswerten(`document.querySelector('[data-fensterschicht]')?.textContent ?? ''`);
/** Bühnenpunkt (Bühnenpixel) → Bildschirmpunkt. */
async function bildschirm(x, y) {
  return b.auswerten(`(() => { const r = document.querySelector('.raumbuehne').getBoundingClientRect(); return [r.left + ${x} / 1600 * r.width, r.top + ${y} / 900 * r.height]; })()`);
}
async function klickeBuehne(x, y) {
  const [sx, sy] = await bildschirm(x, y);
  await b.klick(sx, sy);
}
async function ueber(x, y) {
  const [sx, sy] = await bildschirm(x, y);
  await b.maus(sx - 3, sy);
  await b.maus(sx, sy);
  await b.ruhe();
}
/** Raum der Adresse (`#/box/D3?…` → `box`). */
// Verzögerung des Erklärzettels beim Zeigen: aus der Komponente gelesen, nicht abgeschrieben.
const INFO_ZEIGEN_MS = Number(/const ZEIGEN_MS = (\d+)/.exec(readFileSync(new URL('../src/lib/komponenten/Info.svelte', import.meta.url), 'utf8'))?.[1]);
if (!INFO_ZEIGEN_MS) throw new Error('ZEIGEN_MS in Info.svelte nicht gefunden');
const RAUM_DER_ADRESSE = `location.hash.replace(/^#\\/?/, '').split(/[/?]/)[0]`;
/** Wartet, bis die App den Raum der Adresse zeigt und alle Hotspots treffbar sind (Masken geladen, Figuren gezeichnet). */
async function raumBereit(ms = 30000) {
  const ok = await b.warteAuf(`(() => { const s = document.querySelector('[data-raum]'); const bu = document.querySelector('[data-bereit]');
    return !!s && s.dataset.raum === ${RAUM_DER_ADRESSE} && bu?.dataset.bereit === 'ja'; })()`, ms);
  if (!ok) console.log(`     (Raum nach ${ms / 1000} s nicht bereit: ${await hash()})`);
  return !!ok;
}
/** Setzt die Adresse und wartet, bis die App sie übernommen hat (hashchange). */
async function setzeHash(ziel) {
  await b.auswerten(`new Promise((ok) => { if (location.hash === ${JSON.stringify(ziel)}) return ok(true); addEventListener('hashchange', () => ok(true), { once: true }); location.hash = ${JSON.stringify(ziel)}; })`);
  await b.ruhe();
}
/** Mittelpunkt eines sichtbaren, benutzbaren Elements (CSS-Selektor, optional mit Text) oder `null`. */
async function punkt(selektor, text = null) {
  return b.auswerten(`(() => {
    const k = [...document.querySelectorAll(${JSON.stringify(selektor)})].find((x) => (${JSON.stringify(text)} === null || x.textContent.includes(${JSON.stringify(text)})) && !x.disabled && x.offsetParent);
    if (!k) return null;
    k.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = k.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const oben = document.elementFromPoint(x, y);
    const verdeckt = oben && !k.contains(oben) ? (oben.closest('[class]')?.className ?? oben.tagName) + ': ' + (oben.textContent ?? '').trim().slice(0, 60) : null;
    return [x, y, verdeckt];
  })()`);
}
/**
 * Punkt wie `punkt`, aber erst, wenn die Bilder im Fenster gemalt sind und die Lage über ein Bild hinweg steht: Spät
 * fertige Drachenbilder schieben sonst den Knopf weg, und der Klick ginge daneben (SwiftShader malt langsam).
 */
async function ruhigerPunkt(selektor, text = null) {
  await bilderFertig(20000);
  let p = await punkt(selektor, text);
  for (let i = 0; p && i < 10; i++) {
    await b.ruhe();
    const q = await punkt(selektor, text);
    if (q && q[0] === p[0] && q[1] === p[1]) return q;
    p = q;
  }
  return p;
}
/** Knopf mit Text (zuerst im Fenster, dann überall) per echtem Klick. */
async function klickeKnopf(text, selektor = '[data-fensterschicht] button') {
  const p = (await ruhigerPunkt(selektor, text)) ?? (selektor === '[data-fensterschicht] button' ? await ruhigerPunkt('button', text) : null);
  if (!p) return false;
  if (p[2]) console.log(`     (Klick auf „${text}“ verdeckt von ${p[2]})`);
  await b.klick(p[0], p[1]);
  return true;
}
async function klickeSelektor(selektor) {
  const p = await ruhigerPunkt(selektor);
  if (!p) return false;
  await b.klick(p[0], p[1]);
  return true;
}
/** Wartet, bis das oberste Fenster einen Titel hat, der `bedingung` erfüllt. */
async function warteAufFenster(bedingung, ms = 8000) {
  const ende = Date.now() + ms;
  for (;;) {
    const titel = await fensterTitel();
    if (bedingung(titel) || Date.now() > ende) return titel;
    await warte(100);
  }
}
/** Wartet, bis der Text des Fensters `teil` enthält. */
const warteAufText = (teil, ms = 8000) => b.warteAuf(`(document.querySelector('[data-fensterschicht]')?.textContent ?? '').includes(${JSON.stringify(teil)})`, ms);
/** Sucht im Rahmen eines Objekts einen Punkt, an dem die Statuszeile `text` zeigt (Alphamaske!), in Bühnenpixeln. */
async function treffer(id, text) {
  await raumBereit();
  const r = await b.auswerten(`(() => { const o = document.querySelector('.raumbuehne [data-id=${JSON.stringify(id)}]'); const bu = document.querySelector('.raumbuehne').getBoundingClientRect(); if (!o) return null; const r = o.getBoundingClientRect(); return [(r.left - bu.left) / bu.width * 1600, (r.top - bu.top) / bu.height * 900, r.width / bu.width * 1600, r.height / bu.height * 900]; })()`);
  if (!r) return null;
  for (const fy of [0.6, 0.5, 0.7, 0.4, 0.8, 0.3]) {
    for (const fx of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
      const p = [r[0] + fx * r[2], r[1] + fy * r[3]];
      await ueber(p[0], p[1]);
      if ((await status()).includes(text)) return p;
    }
  }
  return null;
}
/** Hotspot über die Liste für Tastatur und Bildschirmleser auslösen (Fokus + Aktivieren wie mit Enter). */
async function hotspot(text) {
  const ok = await b.auswerten(`(() => { const k = [...document.querySelectorAll('nav[aria-label^="Dinge im Raum"] button')].find((x) => x.textContent.includes(${JSON.stringify(text)})); if (!k) return false; k.focus(); k.click(); return true; })()`);
  await b.ruhe();
  return ok;
}
const gemacht = new Set();
/** Aufnahme unter `screenshots/durchspiel/<name>.jpg` (nur mit --fotos; jede nur einmal). */
async function foto(name) {
  if ((!fotos && name !== einzelFoto) || gemacht.has(name)) return;
  gemacht.add(name);
  await bilderFertig(5000);
  await b.auswerten(`document.fonts.ready.then(() => true)`);
  await b.ruhe();
  mkdirSync(fotoZiel, { recursive: true });
  await b.foto(join(fotoZiel, `${name}.jpg`));
}
const datum = () => b.auswerten(`(() => { const [j, w] = (document.querySelector('[data-datum]')?.dataset.datum ?? '0:0').split(':'); return 'Woche ' + w + ' · Jahr ' + j; })()`);
const jahr = async () => Number(/Jahr (\d+)/.exec(await datum())?.[1] ?? 0);
const wocheImJahr = async () => Number(/Woche (\d+)/.exec(await datum())?.[1] ?? 0);
/** Übrige besondere Tage der Jahreszeit (Leiste). */
const tageUebrig = () => b.auswerten(`Number(document.querySelector('[data-tage-uebrig]')?.dataset.tageUebrig ?? -1)`);
/** Zustand der App aus den Haken am Spiel. */
const zustand = () => b.auswerten(`(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return { raum: s.raum, fenster: s.fenster, woche: Number(s.woche), beschaeftigt: s.beschaeftigt === 'ja' }; })()`);

// Zähler für die Abnahme
const zaehler = { zielschiessen: 0, festtage: 0, selbst: 0, personal: 0, minispiel: 0, namen: 0, ausflug: 0, technik: 0, schau: 0, brutpflege: 0, plan: 0, momente: 0, halte: 0, rueckfragen: 0, zucht: 0 };
/** Text aller Meldungen (Erfolg, Hinweis, Fehler) seit dem letzten Laden der Seite, auch verschwundener. */
const meldungsText = () => b.auswerten(`(window.__meldungen ?? []).join(' | ')`);
/** Wartet, bis eine Meldung `teil` enthält; liefert den Text aller Meldungen. */
async function warteAufMeldung(teil, ms = 8000) {
  await b.warteAuf(`(window.__meldungen ?? []).some((m) => m.includes(${JSON.stringify(teil)}))`, ms);
  return meldungsText();
}
/** Warten, bis alle Drachen- und Eierbilder im Fenster fertig gemalt sind (oder die Zeit um ist). */
async function bilderFertig(ms = 15000) {
  for (let t = 0; t < ms; t += 300) {
    const offen = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [aria-busy=true], [data-fensterschicht] .eibild .platz, [data-fensterschicht] .kopf .platz').length`);
    if (offen === 0) return true;
    await warte(200);
  }
  return false;
}

/** In einen Raum über die Leiste (Tasten 1–6). */
async function raum(taste, ziel) {
  await b.taste('Escape');
  await b.taste(taste);
  await b.warteAuf(`location.hash.startsWith(${JSON.stringify(ziel)})`, 5000);
  await raumBereit();
  return (await hash()).startsWith(ziel);
}

/** In die Box des ersten Drachen im Stall und dort einen Gegenstand anklicken (Bürste, Ball, Sattel). */
async function gegenstandInDerBox(gegenstand, text) {
  if (!(await raum('2', '#/stall'))) return false;
  await hotspot('Box von');
  await b.warteAuf(`location.hash.startsWith('#/box/')`, 5000);
  if (!(await hash()).startsWith('#/box/')) return false;
  const p = await treffer(gegenstand, text);
  if (!p) return false;
  await klickeBuehne(p[0], p[1]);
  return (await warteAufFenster((t) => !!t?.startsWith('Zuwendung'), 3000))?.startsWith('Zuwendung') ?? false;
}

async function ausflug() {
  if (!(await gegenstandInDerBox('ball', 'Ausflug'))) return pruefe(false, 'Ball öffnet die Zuwendung');
  await foto('34-zuwendung-box');
  pruefe(await klickeKnopf('Ziel wählen'), 'Ausflug: Reisekarte öffnen');
  pruefe((await fensterTitel())?.startsWith('Ausflug mit'), `Reisekarte: „${await fensterTitel()}“`);
  await foto('35-ausflug-reisekarte');
  pruefe(await klickeKnopf('Aufbrechen'), 'Ausflug: aufbrechen');
  await b.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-ausflug-wahl] button').length === 2`, 3000);
  pruefe((await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-ausflug-wahl] button').length`)) === 2, 'Szene mit zwei Wahlmöglichkeiten');
  await foto('36-ausflug-szene');
  // Weiter ist gesperrt, solange die Wahl aussteht – die Statuszeile sagt warum
  await b.auswerten(`document.querySelector('[data-weiter="bis-halt"]').getAttribute('aria-disabled')`).then((x) => pruefe(x === 'true', '„Weiter“ ist während der Szene gesperrt'));
  pruefe(await klickeSelektor('[data-fensterschicht] [data-ausflug-wahl] button'), 'Ausflug: Wahl A');
  const titel = await warteAufFenster((t) => !!t && !t.startsWith('Ausflug'), 3000);
  pruefe(!!titel && !(titel.startsWith('Ausflug')), `Ergebnis des Ausflugs: „${titel}“`);
  pruefe((await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-wirkungen] li').length`)) > 0, 'Ergebnis nennt Wirkungen');
  await foto('37-ausflug-ergebnis');
  zaehler.ausflug++;
  await schliesseAlles();
}

async function technik() {
  if (!(await gegenstandInDerBox('sattel', 'Technik'))) return pruefe(false, 'Sattel öffnet die Zuwendung');
  pruefe(await klickeKnopf('Techniken'), 'Technik üben öffnen');
  pruefe((await fensterTitel())?.startsWith('Technik üben'), `Fenster „${await fensterTitel()}“`);
  await foto('38-technik-ueben');
  pruefe(await klickeKnopf('Üben (1 Tag)'), 'Technik: einen Tag üben');
  pruefe(await warteAufText('1 von 3', 3000), 'Fortschritt 1 von 3');
  zaehler.technik++;
  await schliesseAlles();
}

async function schauvorbereitung() {
  if (!(await gegenstandInDerBox('buerste', 'Schauvorbereitung'))) return pruefe(false, 'Bürste öffnet die Zuwendung');
  pruefe(await klickeKnopf('Vorbereiten'), 'Schauvorbereitung');
  pruefe(await warteAufText('Was der Tag gebracht hat', 3000), 'Ergebnis der Schauvorbereitung');
  await foto('39-schauvorbereitung');
  zaehler.schau++;
  await schliesseAlles();
}

async function schliesseAlles() {
  for (let i = 0; i < 6 && (await fensterTitel()) !== null; i++) {
    if ((await fensterTitel())?.includes('Weiter')) break;
    await b.taste('Escape');
  }
}

/** Assistenzmodus über das Menü einschalten. */
async function assistenzAn() {
  await b.taste('Escape');
  await b.taste('m');
  await klickeKnopf('Einstellungen');
  const an = await b.auswerten(`document.querySelector('[data-fensterschicht] [data-einstellung="assistenzmodus"] input')?.checked`);
  if (!an) {
    const p = await b.auswerten(`(() => { const r = document.querySelector('[data-fensterschicht] [data-einstellung="assistenzmodus"]').getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`);
    await b.klick(p[0], p[1]);
  }
  pruefe(await b.auswerten(`document.querySelector('[data-fensterschicht] [data-einstellung="assistenzmodus"] input')?.checked`), 'Assistenzmodus über das Menü an');
  await b.taste('Escape');
}

/** Festtag am Anschlagbrett: einen selbst führen, einen vom Personal, austragen, Ergebnisse. */
async function festtag(mitMinispiel) {
  pruefe((await fensterTitel()) === 'Anschlagbrett', 'Halt „Festtag“ führt zum Anschlagbrett');
  pruefe((await hash()).startsWith('#/stadt'), '… in der Stadt');
  await foto('31-anschlagbrett-festtag');
  const vorher = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-nennung]').length`);
  let neu = 0;
  if (await klickeKnopf('Selbst führen', '[data-fensterschicht] [data-plakat] button')) {
    zaehler.selbst++;
    neu++;
  }
  if (await klickeKnopf('führt', '[data-fensterschicht] [data-plakat] button')) {
    zaehler.personal++;
    neu++;
  }
  const nachher = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-nennung]').length`);
  pruefe(neu > 0 && nachher === vorher + neu, `${neu} ${neu === 1 ? 'Drache' : 'Drachen'} genannt (zusammen ${nachher})`);
  pruefe((await fensterText()).includes('selbst geführt') && (await fensterText()).includes('führt'), 'ein Start selbst geführt, einer vom Personal');
  await foto('32-anschlagbrett-genannt');
  if (mitMinispiel) await setzeHash('#/stadt?test=gut');
  pruefe(await klickeKnopf('Starts austragen'), 'Starts austragen');
  const ergebnisTitel = (t) => !!t && (t.startsWith('Siegerurkunde') || t.startsWith('Urkunde') || t.startsWith('Ergebnisse'));
  // Ein Bindungsmoment (der selbst geführte Start stärkt die Bindung) kann über dem Ergebnis liegen.
  const moment = (t) => !!t && / und du: (Verbunden|Seelenband)$/.test(t);
  // Das Minispiel läuft in Echtzeit (Spielzeit aus der Uhr); mit SwiftShader dauern Laden und Countdown länger
  let titel = await warteAufFenster((t) => ergebnisTitel(t) || moment(t), mitMinispiel ? 180000 : 12000);
  if (mitMinispiel) zaehler.minispiel++;
  if (moment(titel)) {
    await bindungsmoment();
    titel = await warteAufFenster(ergebnisTitel, 5000);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster für alle Starts: „${titel}“`);
  if (!ergebnisTitel(titel)) console.log(`     (Zustand ${JSON.stringify(await zustand())}, Meldungen: ${(await meldungsText()).slice(-300)})`);
  if ((await fensterTitel()) && !ergebnisTitel(await fensterTitel())) await bindungsmoment();
  const starts = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-startergebnis]').length`);
  pruefe(starts >= 2, `Ergebnis zeigt ${starts} Starts`);
  pruefe((await fensterText()).includes('selbst geführt') && (await fensterText()).includes('vom Personal geführt'), 'Ergebnis: selbst geführt und vom Personal');
  await foto(mitMinispiel ? '33-ergebnis-festtag' : '33b-ergebnis-festtag');
  zaehler.festtage++;
  if (mitMinispiel) await setzeHash('#/stadt');
  await schliesseAlles();
}

async function bindungsmoment() {
  const t = await fensterTitel();
  pruefe((await fensterText()).includes('Neu:'), `Bindungsmoment „${t}“ nennt die neue Möglichkeit`);
  await foto('40-bindungsmoment');
  zaehler.momente++;
  await klickeKnopf('Schließen');
}

async function namenGeben(name) {
  pruefe((await warteAufFenster((t) => t === 'Namen geben', 3000)) === 'Namen geben', 'Namensfenster offen');
  await b.sende('Input.insertText', { text: name });
  await b.ruhe();
  pruefe(await klickeKnopf('Namen geben'), `Namen „${name}“ bestätigen`);
  zaehler.namen++;
}

/** Ein Halt: alle Fenster abarbeiten, offene Anlässe behandeln. */
async function behandleHalt(nr) {
  await warteAufFenster((t) => t !== null, 4000);
  for (let runde = 0; runde < 12; runde++) {
    const titel = await fensterTitel();
    if (titel === null) return;
    if (titel === 'Plan der Jahreszeit') {
      await foto('30-plan-der-jahreszeit');
      // neuen Jungtieren einen Schwerpunkt geben, wenn ein Platz frei ist
      await klickeSelektor('[data-fensterschicht] tr[data-plan-drache]:last-child [data-plan-mehr="pflegen"]');
      if (await klickeKnopf('Plan bestätigen')) zaehler.plan++;
      else await b.taste('Escape');
      continue;
    }
    if (titel === 'Halt' || titel === 'Die Zeit läuft') {
      zaehler.halte++;
      if (nr === 1) await foto('41-halt-bericht');
      const anlaesse = await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] [data-anlass="offen"]')].map((li) => li.textContent.trim())`);
      if (anlaesse.length === 0) {
        await b.taste('Escape');
        continue;
      }
      const text = anlaesse[0];
      console.log(`     Halt: ${text.slice(0, 110)}`);
      await klickeSelektor('[data-fensterschicht] [data-anlass="offen"] button');
      // der Anlass führt in einen Raum und bzw. oder öffnet ein Fenster
      await b.warteAuf(`document.querySelector('[data-raum]')?.dataset.raum === ${RAUM_DER_ADRESSE}`, 5000);
      const ziel = await warteAufFenster((t) => t !== 'Halt' && t !== 'Die Zeit läuft', 3000);
      if (ziel === 'Anschlagbrett') {
        await festtag(zaehler.festtage === 0);
        if (zaehler.festtage === 1) await assistenzAn();
      } else if (ziel === 'Namen geben') {
        await namenGeben(['Glimmer', 'Zunder', 'Ember', 'Flimmer', 'Asche'][zaehler.namen] ?? `Funke${zaehler.namen}`);
        if (zaehler.namen === 1) await foto('durchspiel-schluepfling');
      } else if (ziel === 'Kinderstube') {
        await foto('42-kinderstube');
        await klickeKnopf('Behalten');
      } else if (ziel?.startsWith('Ei von') || ziel?.startsWith('Gelege von')) {
        if (!(await klickeKnopf('Selbst ausbrüten'))) await klickeKnopf('An einen Halter');
      } else if (ziel === 'Paarungsbuch' || ziel?.startsWith('Verpaarung')) {
        await klickeKnopf('Verpaaren');
      } else if (ziel === 'Plan der Jahreszeit') {
        if (await klickeKnopf('Plan bestätigen')) zaehler.plan++;
      } else if (ziel) {
        // Brief, Bindungsmoment, Finanzen …: ansehen und weglegen
        if ((await fensterText()).includes('Neu:')) await bindungsmoment();
      }
      await schliesseAlles();
      // zurück zum Halt, falls noch etwas offen ist
      if ((await b.auswerten(`!!document.querySelector('[data-halt-hinweis]')`)) && runde < 10) {
        await klickeSelektor('[data-halt-hinweis]');
      }
      continue;
    }
    if (titel === 'Weiter?' || titel === 'Eine Woche weiter?') return;
    if ((await fensterText()).includes('Neu:')) {
      await bindungsmoment();
      continue;
    }
    await b.taste('Escape');
  }
}

/** „Weiter“ in der Leiste; fragt das Spiel nach, wird je nach Lage bestätigt. */
async function weiter(einzel = false) {
  await schliesseAlles();
  const vorher = (await zustand()).woche;
  pruefe(await klickeSelektor(einzel ? '[data-weiter="eine-woche"]' : '[data-weiter="bis-halt"]'), einzel ? '„+1“ (nur eine Woche)' : '„Weiter“');
  // entweder die Rückfrage oder die Woche läuft (Sanduhr) und danach steht das Halt-Fenster
  const gelaufen = `(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return s.beschaeftigt === 'nein' && (s.fenster === 'weiterFragen' || Number(s.woche) !== ${vorher}); })()`;
  await b.warteAuf(gelaufen, 10000);
  if ((await zustand()).fenster === 'weiterFragen') {
    zaehler.rueckfragen++;
    await foto('43-rueckfrage-weiter');
    if (!(await klickeKnopf('Bestätigen, weiter'))) await klickeKnopf('Trotzdem weiter');
    await b.warteAuf(`(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return s.beschaeftigt === 'nein' && Number(s.woche) !== ${vorher}; })()`, 10000);
  }
  await b.ruhe();
}

/**
 * Zucht über die Oberfläche (ADR 0012): im Vorführstand `zucht` Verpaarung mit einem Deckrüden, Eier vergleichen und
 * entscheiden, Paarungsbuch mit Nachwuchs-Vorschau, Schlupfbrief ins Zuchtbuch, Zuchtbuch und Farbschläge; im
 * Vorführstand `erwachsen` die Kinderstube; im eigenen Spiel ein vorbereiteter Spielstand und einmal „Weiter“.
 */
async function zuchtDurchlauf() {
  console.log('     Zucht-Durchlauf (Vorführstand „zucht“)');
  await b.gehe(`http://127.0.0.1:${port}/?demo=zucht#/stadt`, 0);
  await raumBereit();
  pruefe((await hash()).startsWith('#/stadt'), 'Vorführstand „zucht“ in der Stadt');
  // Verbandshaus → Deckkatalog
  pruefe(await hotspot('Verbandshaus'), 'Hotspot „Verbandshaus“');
  pruefe((await fensterTitel()) === 'Verbandshaus', `Verbandshaus: „${await fensterTitel()}“`);
  pruefe(await klickeKnopf('Deckkatalog'), 'Verbandshaus → Deckkatalog');
  pruefe((await fensterTitel()) === 'Deckkatalog des Verbands', `Deckkatalog offen: „${await fensterTitel()}“`);
  await bilderFertig();
  const rueden = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-deckruede]').length`);
  pruefe(rueden >= 3, `Deckkatalog zeigt ${rueden} Deckrüden mit Bild`);
  pruefe(await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] [data-deckruede] img')].length`) >= 3, 'Deckrüden sind gezeichnet');
  // ein Rüde einer verbreiteten Art: seltene (Lindwurm) stehen vorn, kreuzen sich mit der Stute aber nur fern
  pruefe(await klickeKnopf('Wählen', '[data-fensterschicht] [data-deckruede]:not(:has([data-selten])) button'), 'einen Deckrüden wählen');
  pruefe((await fensterText()).includes('Chance auf ein Gelege'), 'Verpaarungsvorschau erscheint');
  await foto('70-deckkatalog-gewaehlt');
  pruefe(await klickeKnopf('Verpaaren', '[data-fensterschicht] [data-paarwahl] button'), 'mit dem Deckrüden verpaaren');
  const eiTitel = await warteAufFenster((t) => !!t && (t.startsWith('Gelege von') || t.startsWith('Ei von')), 3000);
  pruefe(!!eiTitel && (eiTitel.startsWith('Gelege von') || eiTitel.startsWith('Ei von')), `nach dem Gelege: Vergleich der Eier („${eiTitel}“) – ${await meldungsText()}`);
  await bilderFertig();
  const spalten = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-ei-spalte]').length`);
  pruefe(spalten >= 2, `${spalten} Eier nebeneinander`);
  pruefe(await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] [data-ei-spalte] img')].length`) === spalten, 'jedes Ei ist gezeichnet');
  pruefe((await fensterText()).includes('Zuchtziele') || (await fensterText()).includes('Pigmentprisma'), 'Befunde der Geräte je Bereich');
  await foto('71-ei-vergleich-deckrued');
  pruefe(await klickeKnopf('Selbst ausbrüten'), 'Ei 1 selbst ausbrüten');
  pruefe(await warteAufText('im Nest', 3000), 'Ei 1 liegt im Nest');
  pruefe(await klickeKnopf('An einen Halter'), 'Ei 2 an einen Halter');
  pruefe(await warteAufText('abgegeben', 3000), `Ei 2 abgegeben (${await meldungsText()})`);
  await foto('72-ei-entschieden');
  zaehler.zucht++;
  await schliesseAlles();

  // Paarungsbuch im Bruthaus: Partner aus drei Gruppen, Nachwuchs-Vorschau als Bilder
  await raum('3', '#/bruthaus');
  pruefe(await hotspot('Paarungsbuch'), 'Hotspot „Paarungsbuch“');
  pruefe((await fensterTitel()) === 'Paarungsbuch', 'Paarungsbuch offen');
  const gruppen = await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] optgroup')].map((g) => g.label)`);
  pruefe(gruppen.length === 3, `Vater aus ${gruppen.join(', ')}`);
  await bilderFertig(20000);
  const kinder = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-moegliches-kind] img').length`);
  pruefe(kinder >= 2, `Nachwuchs-Vorschau: ${kinder} mögliche Kinder gezeichnet`);
  await foto('73-paarungsbuch-nachwuchs');
  await schliesseAlles();

  // Schlupfbrief: Bild, Halter, ins Zuchtbuch
  await b.taste('p');
  pruefe(await klickeKnopf('ist geschlüpft'), 'Post: den Schlupfbrief öffnen');
  await bilderFertig();
  pruefe(await b.auswerten(`!!document.querySelector('[data-fensterschicht] [data-briefbild] img')`), 'Schlupfbrief zeigt den gezeichneten Schlüpfling');
  pruefe((await fensterText()).includes('Was du über'), 'Schlupfbrief nennt, was bekannt ist');
  pruefe(await klickeKnopf('Ins Zuchtbuch'), 'Schlupfbrief: ins Zuchtbuch eintragen');
  pruefe((await warteAufMeldung('Zuchtbuch', 3000)).includes('Zuchtbuch'), `eingetragen: ${await meldungsText()}`);
  await foto('74-schlupfbrief-eingetragen');
  pruefe(await klickeKnopf('Im Zuchtbuch'), 'vom Brief ins Zuchtbuch');
  pruefe((await fensterTitel()) === 'Zuchtbuch', 'Zuchtbuch offen');
  await bilderFertig();
  pruefe((await fensterText()).includes('Im Zuchtbuch eingetragen'), 'das neue Tier ist eingetragen');
  // ein Tier mit Eltern wählen: Verwandte nennen ihre Beziehung
  pruefe(await klickeKnopf('Stammbaum der Linie'), 'Zuchtbuch: Stammbaum');
  pruefe(await klickeKnopf('Funkel', '[data-fensterschicht] [data-karte]'), 'Zuchtbuch: Funkel wählen');
  pruefe(await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-karte][data-verwandt]').length`) >= 2, 'Verwandte sind markiert (Wort an der Karte)');
  pruefe(await klickeKnopf('Zuchtbuch (', '[data-fensterschicht] [role="tab"]'), 'Zuchtbuch: die zwölf Plätze');
  pruefe(await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-zuchtbuchplatz]').length`) === 12, 'zwölf Plätze');
  await schliesseAlles();
  // Farbschläge über das Verbandshaus
  await raum('6', '#/stadt');
  await hotspot('Verbandshaus');
  pruefe(await klickeKnopf('Farbschläge'), 'Verbandshaus → Farbschläge');
  pruefe((await fensterTitel()) === 'Farbschläge', 'Farbschläge offen');
  pruefe((await fensterText()).includes('von 3'), 'Fortschritt in Zahlen');
  await schliesseAlles();
  // Knochenleuchte im Labor
  await raum('4', '#/labor');
  pruefe(await hotspot('Knochenleuchte'), 'Knochenleuchte im Labor');
  pruefe((await fensterText()).includes('Potenzial'), 'Knochenleuchte zeigt das Potenzial');
  await schliesseAlles();

  // Kinderstube: Jungtier im Bruthaus anklicken, vermitteln
  console.log('     Kinderstube (Vorführstand „erwachsen“)');
  // die Kinderstube liegt rechts im Panorama des Bruthauses
  await b.gehe(`http://127.0.0.1:${port}/?demo=erwachsen#/bruthaus?blick=1`, 0);
  await raumBereit();
  const jung = await b.auswerten(`document.querySelector('.objekt.figur.drache')?.dataset.id`);
  const p = jung ? await treffer(jung, 'Kinderstube') : null;
  pruefe(p !== null, `das Jungtier steht in der Kinderstube: „${await status()}“`);
  if (p) await klickeBuehne(p[0], p[1]);
  pruefe((await warteAufFenster((t) => t === 'Kinderstube', 3000)) === 'Kinderstube', 'Klick auf das Jungtier öffnet die Kinderstube');
  pruefe((await fensterText()).includes('Standardtreue') && (await fensterText()).includes('Drei Wege'), 'Entscheidung mit Standardvergleich und drei Wegen');
  pruefe(await klickeKnopf('Vermitteln'), 'Kinderstube: vermitteln');
  pruefe((await warteAufMeldung('lebt jetzt bei', 5000)).includes('lebt jetzt bei'), `vermittelt: ${await meldungsText()}`);
  pruefe(await warteAufText('leer', 3000), 'die Kinderstube ist danach leer');
  zaehler.zucht++;
  await schliesseAlles();

  // Vorbereiteter Spielstand im eigenen Spiel laden, einmal „Weiter“
  console.log('     Vorbereiteter Spielstand');
  await b.gehe(`http://127.0.0.1:${port}/#/hof`, 0);
  await warteAufFenster((t) => t !== null, 2000);
  await schliesseAlles();
  await b.taste('m');
  await klickeKnopf('Spielstand');
  pruefe(await klickeKnopf('Spielstände'), 'Menü → Vorbereitete Spielstände');
  // die Liste wird nachgeladen (spielstaende/index.json)
  await b.warteAuf(`document.querySelectorAll('[data-fensterschicht] [data-spielstand]').length > 0 || /keine/i.test(document.querySelector('[data-fensterschicht]')?.textContent ?? '')`, 5000);
  const staende = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-spielstand]').length`);
  if (staende === 0) {
    console.log(`     (keine vorbereiteten Spielstände: ${(await fensterText()).slice(0, 120)})`);
    pruefe((await fensterText()).includes('keine') || (await fensterText()).includes('Keine'), 'ohne Verzeichnis: Hinweis statt Fehler');
  } else {
    pruefe(staende >= 1, `${staende} vorbereitete Spielstände mit Titel und Beschreibung`);
    await foto('75-vorbereitete-spielstaende');
    pruefe(await klickeKnopf('Laden …'), 'einen Stand wählen');
    pruefe((await fensterText()).includes('ersetzt'), 'Hinweis: der laufende Stand wird ersetzt');
    pruefe(await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] button')].some((k) => k.textContent.includes('sichern'))`), 'Angebot, ihn vorher als Datei zu sichern');
    const vorher = await datum();
    pruefe(await klickeKnopf('Laden und ersetzen'), 'laden und ersetzen');
    pruefe((await warteAufMeldung('geladen', 5000)).includes('geladen'), `geladen: ${await meldungsText()}`);
    await warteAufFenster((t) => t === 'Halt' || t === 'Die Zeit läuft', 3000);
    pruefe((await datum()) !== vorher, `anderes Datum: ${await datum()}`);
    pruefe(['Halt', 'Die Zeit läuft'].includes(await fensterTitel()), 'danach: was ansteht');
    const geladen = await datum();
    await weiter();
    await warteAufFenster((x) => x !== null, 6000);
    pruefe((await datum()) !== geladen, `einmal „Weiter“: ${geladen} → ${await datum()}`);
    await schliesseAlles();
    await archivierteRangliste();
  }
}

/**
 * Archivierte Rangliste (Spielstand-Version 5): Im eben geladenen Stand (der erste der Liste) zeigt ein Festtag, der
 * älter als ein Spieljahr ist, nur Podest und eigene Drachen mit ihren Plätzen, dazwischen „…“.
 */
async function archivierteRangliste() {
  const index = await (await fetch(`http://127.0.0.1:${port}/spielstaende/index.json`)).json();
  const roh = await (await fetch(`http://127.0.0.1:${port}/spielstaende/${index[0].datei}`)).json();
  const alt = roh.stand.wettbewerb.ergebnisse.find((e) => e.rangliste.length < e.teilnehmer && e.rangliste.some((x) => x.platz > 3));
  if (!alt) {
    console.log('     (kein archiviertes Ergebnis mit Lücke im ersten vorbereiteten Stand)');
    return;
  }
  // neu laden (anderer Suchteil), damit das Fenster aus der Adresse aufgeht; der geladene Stand ist gespeichert
  await b.gehe(`http://127.0.0.1:${port}/?ansicht=archiv#/kontor?fenster=ergebnis:${alt.festtag}`, 0);
  await warteAufFenster((x) => x !== null && x !== 'Halt', 6000);
  pruefe((await fensterText()).includes('(Auszug)'), `Ergebnisse ${alt.festtag}: Rangliste als Auszug`);
  pruefe(await klickeSelektor('[data-fensterschicht] details summary'), 'Rangliste aufklappen');
  await b.auswerten(`document.querySelectorAll('[data-fensterschicht] details').forEach((d) => { d.open = true; })`);
  await b.ruhe();
  const plaetze = await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] details')].map((d) => [...d.querySelectorAll('tbody tr:not([data-luecke]) td:first-child')].map((t) => t.textContent.trim()))`);
  const luecken = await b.auswerten(`document.querySelectorAll('[data-fensterschicht] details tbody tr[data-luecke]').length`);
  pruefe(plaetze.some((p) => p.includes(`${alt.rangliste.at(-1).platz}.`)) && luecken > 0, `Plätze aus der vollständigen Liste mit Lücken: ${JSON.stringify(plaetze)}`);
  await foto('88-ergebnis-rangliste-archiviert');
  await schliesseAlles();
}

/** Offene Erklärzettel (sichtbar). */
const zettel = () => b.auswerten(`[...document.querySelectorAll('[data-erklaerzettel]')].filter((z) => getComputedStyle(z).visibility === 'visible').map((z) => z.textContent.trim())`);

/**
 * Info-Zeichen und Handbuch (ADR 0016) im Einstieg: Zeigen mit der Maus öffnet nach kurzer Verzögerung, Weggehen
 * schließt; Klick öffnet, Escape schließt nur den Zettel; immer nur ein Zettel; Tastatur (Fokus, Enter, Escape);
 * der Zettel bleibt in der Bühne und verdeckt das Zeichen nicht; „Im Handbuch“ und Taste B öffnen das Handbuch.
 */
async function infoZeichen() {
  const mitte = (sel) => b.auswerten(`(() => { const k = document.querySelector(${JSON.stringify(sel)}); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const sp = await mitte('[data-fensterschicht] [data-info="schwerpunkt"]');
  if (!sp) return pruefe(false, 'Info-Zeichen „Schwerpunkt“ im Einstieg');
  // Zeigen mit der Maus
  // Der Zettel öffnet erst nach einer kurzen Verzögerung (App). „Nicht sofort offen“ lässt sich nur prüfen, wenn der
  // Browser schneller antwortet als diese Verzögerung; auf langsamen Rechnern (Software-Rendering in der CI) ist sie
  // vorbei, bevor die Abfrage zurück ist. Dann wird die Prüfung als nicht messbar vermerkt statt als Fehler gewertet.
  const gezeigtUm = Date.now();
  await b.maus(sp[0] - 2, sp[1]);
  await b.maus(sp[0], sp[1]);
  const sofortOffen = (await zettel()).length > 0;
  const gebraucht = Date.now() - gezeigtUm;
  if (gebraucht < INFO_ZEIGEN_MS * 0.6) pruefe(!sofortOffen, 'Info: beim Zeigen nicht sofort offen');
  else console.log(`     Info: „nicht sofort offen“ nicht messbar (Abfrage brauchte ${gebraucht} ms)`);
  await b.ruhe();
  // die Verzögerung beim Zeigen ist gewollt (App); gewartet wird, bis der Zettel sichtbar ist
  await b.warteAuf(`[...document.querySelectorAll('[data-erklaerzettel]')].some((z) => getComputedStyle(z).visibility === 'visible')`, 3000);
  const z = await zettel();
  pruefe(z.length === 1 && z[0].startsWith('Schwerpunkt'), `Info: Zeigen öffnet den Zettel nach kurzer Verzögerung („${(z[0] ?? '').slice(0, 40)}“)`);
  const lage = await b.auswerten(`(() => { const z = document.querySelector('[data-erklaerzettel]').getBoundingClientRect(); const i = document.querySelector('[data-fensterschicht] [data-info="schwerpunkt"]').getBoundingClientRect(); const bu = document.querySelector('.buehnenflaeche').getBoundingClientRect();
    const drin = z.left >= bu.left && z.right <= bu.right && z.top >= bu.top && z.bottom <= bu.bottom; const deckt = !(z.right < i.left || z.left > i.right || z.bottom < i.top || z.top > i.bottom); return { drin, deckt }; })()`);
  pruefe(lage.drin && !lage.deckt, `Info: Zettel bleibt in der Bühne und verdeckt das Zeichen nicht (${JSON.stringify(lage)})`);
  await b.maus(sp[0] - 200, sp[1] + 200);
  await b.warteAuf(`![...document.querySelectorAll('[data-erklaerzettel]')].some((z) => getComputedStyle(z).visibility === 'visible')`, 3000);
  pruefe((await zettel()).length === 0, 'Info: Weggehen mit der Maus schließt den Zettel');
  // Klick, immer nur ein Zettel, Escape schließt nur den Zettel
  await b.klick(sp[0], sp[1]);
  const halt = await mitte('[data-fensterschicht] [data-info="halt"]');
  await b.klick(halt[0], halt[1]);
  const zwei = await zettel();
  pruefe(zwei.length === 1 && zwei[0].startsWith('Halt'), `Info: immer nur ein Zettel offen (${zwei.length})`);
  await b.taste('Escape');
  pruefe((await zettel()).length === 0 && (await fensterTitel())?.startsWith('Willkommen'), 'Info: Escape schließt den Zettel, das Fenster bleibt');
  await b.klick(halt[0], halt[1]);
  await b.klick(halt[0] - 300, halt[1] - 150);
  pruefe((await zettel()).length === 0 && (await fensterTitel())?.startsWith('Willkommen'), 'Info: Klick daneben schließt den Zettel');
  // Tastatur
  await b.auswerten(`document.querySelector('[data-fensterschicht] [data-info="weiter"]').focus()`);
  await b.sende('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await b.sende('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await b.ruhe();
  const tz = await zettel();
  pruefe(tz.length === 1 && tz[0].startsWith('Weiter') && (await b.auswerten(`document.activeElement?.getAttribute('aria-expanded')`)) === 'true', 'Info: Eingabetaste öffnet den Zettel');
  pruefe((await b.auswerten(`document.activeElement?.getAttribute('aria-label') ?? ''`)).startsWith('Erklärung:'), 'Info: Zeichen ist für Bildschirmleser benannt');
  await b.taste('Escape');
  pruefe((await zettel()).length === 0 && (await b.auswerten(`document.activeElement?.dataset.info ?? ''`)) === 'weiter', 'Info: Escape schließt, der Fokus bleibt am Zeichen');
  // Handbuch über den Zettel und über Taste B
  await b.klick(sp[0], sp[1]);
  pruefe(await klickeSelektor('[data-erklaerzettel] [data-zum-handbuch]'), 'Info: Verweis „Im Handbuch“');
  pruefe((await fensterTitel()) === 'Handbuch', 'Handbuch aufgeschlagen');
  pruefe((await b.auswerten(`document.querySelector('[data-fensterschicht] [data-eintrag][data-markiert] dt')?.textContent ?? ''`)) === 'Schwerpunkt', 'Handbuch: Eintrag „Schwerpunkt“ markiert');
  await foto('durchspiel-2-handbuch');
  await b.taste('Escape');
  pruefe((await fensterTitel())?.startsWith('Willkommen'), 'Esc schließt das Handbuch, der Einstieg bleibt');
}

/** Das erste Spieljahr über die Oberfläche (siehe oben). */
async function jahrDurchlauf() {
  await b.gehe(`http://127.0.0.1:${port}/?seed=${seed}#/hof`, 0);
  pruefe((await warteAufFenster((t) => !!t?.startsWith('Willkommen'), 5000))?.startsWith('Willkommen'), 'Einstieg erscheint beim ersten Spiel');
  pruefe(await b.auswerten(`!!document.querySelector('[data-fensterschicht] [data-info="grundton"]')`), 'Einstieg: Lehrgen am Grundton mit Info-Zeichen');
  await foto('durchspiel-1-einstieg');
  await infoZeichen();
  pruefe(await klickeKnopf('Plan festlegen'), 'Einstieg schließen');
  pruefe((await fensterTitel()) === 'Plan der Jahreszeit', 'danach der Plan des Frühlings');
  pruefe((await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-schwerpunktplatz]').length`)) === 5, 'fünf Schwerpunkte');
  // einen Schwerpunkt umstellen: im freien Platz Training Rennen für den ersten Drachen
  pruefe(await klickeSelektor('[data-fensterschicht] tr[data-plan-drache]:first-child [data-plan-mehr="rennen"]'), 'Plan: Training Rennen einplanen');
  pruefe((await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-schwerpunktplatz="frei"]').length`)) === 0, 'Plan: alle fünf Schwerpunkte vergeben');
  await foto('30-plan-der-jahreszeit');
  pruefe(await klickeKnopf('Plan bestätigen'), 'Plan bestätigen');
  zaehler.plan++;
  pruefe((await fensterTitel()) === null, 'kein Fenster mehr offen');

  // Übersicht: Hover über dem Stall → Statuszeile und Hervorhebung
  await raumBereit();
  await ueber(1029, 540);
  pruefe((await status()).includes('Holzstall'), `Statuszeile beim Stall: „${await status()}“`);
  await klickeBuehne(1029, 540);
  await b.warteAuf(`location.hash === '#/stall'`, 5000);
  pruefe((await hash()) === '#/stall', 'Klick auf den Stall betritt ihn');
  await raumBereit();
  pruefe((await b.auswerten(`document.querySelectorAll('.objekt.figur.drache').length`)) === 2, 'im Stall stehen die zwei Gründer');
  const tafel = await treffer('tafel', 'Plan der Jahreszeit');
  pruefe(tafel !== null, `Schiefertafel nennt den Plan der Jahreszeit: „${await status()}“`);
  await klickeBuehne(tafel[0], tafel[1]);
  pruefe((await warteAufFenster((t) => t === 'Plan der Jahreszeit', 3000)) === 'Plan der Jahreszeit', 'Schiefertafel öffnet den Plan der Jahreszeit');
  await b.taste('Escape');

  // Bruthaus: Brutpflege am Ei (besonderer Tag)
  const tageAmAnfang = await tageUebrig();
  await b.taste('3');
  await b.warteAuf(`location.hash.startsWith('#/bruthaus')`, 5000);
  await raumBereit();
  const ei = await b.auswerten(`document.querySelector('.objekt.figur.ei')?.dataset.id`);
  const eiMitte = ei ? await treffer(ei, 'Ei von') : null;
  pruefe(eiMitte !== null, 'das erste Ei liegt im Nest');
  await klickeBuehne(eiMitte[0], eiMitte[1]);
  pruefe((await warteAufFenster((t) => !!t?.startsWith('Ei von'), 3000))?.startsWith('Ei von'), 'Klick auf das Ei öffnet das Ei-Fenster');
  pruefe(await klickeKnopf('Brutpflege'), 'Brutpflege (besonderer Tag)');
  pruefe(await warteAufText('Was der Tag gebracht hat', 3000), 'Szene der Brutpflege mit Wirkungen');
  await foto('44-brutpflege');
  zaehler.brutpflege++;
  await schliesseAlles();
  pruefe((await tageUebrig()) === tageAmAnfang - 1, 'Leiste: ein besonderer Tag verbraucht');

  // Ausflug und Technik im Frühling
  await ausflug();
  await technik();
  pruefe((await tageUebrig()) === 0, 'Leiste: alle Tage des Frühlings verbraucht');

  // Standardtafel im Kontor (grüne Tafel)
  await raum('5', '#/kontor');
  pruefe(await hotspot('Standardtafel'), 'Hotspot „Standardtafel“ im Kontor');
  pruefe((await warteAufFenster((t) => !!t?.startsWith('Standardtafel'), 3000))?.startsWith('Standardtafel'), `Standardtafel im Kontor: „${await fensterTitel()}“`);
  await foto('45-standardtafel');
  await b.taste('Escape');

  // Das Jahr: „Weiter“ über alle Halte
  let nr = 0;
  let einzelGetestet = false;
  for (let i = 0; i < 60 && (await jahr()) === 1; i++) {
    const vorher = `${await datum()}`;
    const einzel = !einzelGetestet && i === 3;
    await weiter(einzel);
    if (einzel) {
      einzelGetestet = true;
      pruefe((await datum()) !== vorher, `„+1“: eine Woche weiter (${await datum()})`);
    }
    nr++;
    await behandleHalt(nr);
    const w = await wocheImJahr();
    // Sommer: Schauvorbereitung für den nächsten Festtag
    if (w >= 7 && w < 8 && zaehler.schau === 0) await schauvorbereitung();
    if (w >= 13 && !gemacht.has('46-kalender') && fotos) {
      await raum('5', '#/kontor');
      await hotspot('Wandkalender');
      await foto('46-kalender');
      await schliesseAlles();
    }
  }
  pruefe((await jahr()) === 2, `ein ganzes Jahr gespielt (${await datum()})`);

  // Jahreswertung und Ehrung
  await raum('6', '#/stadt');
  await schliesseAlles();
  pruefe(await hotspot('Anschlagbrett'), 'Anschlagbrett über die Hotspot-Liste');
  pruefe(await klickeKnopf('Jahreswertung'), 'Jahreswertung vom Anschlagbrett');
  pruefe((await fensterTitel()) === 'Jahreswertung der Gestüte', 'Jahreswertung offen');
  pruefe((await fensterText()).includes('dein Gestüt'), 'das eigene Gestüt ist markiert');
  await foto('47-jahreswertung');
  await schliesseAlles();

  // Tastatur: Tab auf den ersten Hotspot, H hebt alle hervor, A zeigt den Halt
  await b.auswerten(`document.activeElement?.blur()`);
  await b.taste('Tab', 'Tab');
  await b.taste('Tab', 'Tab');
  const fokus = await b.auswerten(`document.activeElement?.closest('nav[aria-label^="Dinge im Raum"], .leiste') ? document.activeElement.textContent.trim() : ''`);
  pruefe(fokus.length > 0, `Tab erreicht Bedienelemente: „${fokus.slice(0, 60)}“`);
  await b.taste('h');
  pruefe(await b.auswerten(`document.querySelector('.raumbuehne').classList.contains('alle-zeigen')`), 'Taste H hebt alle Hotspots hervor');
  await b.taste('h');
  await b.taste('a');
  pruefe(['Halt', 'Die Zeit läuft'].includes(await fensterTitel()), 'Taste A zeigt, was ansteht');
  await b.taste('Escape');
  await b.taste('b');
  pruefe((await fensterTitel()) === 'Handbuch', 'Taste B öffnet das Handbuch');
  pruefe((await b.auswerten(`document.querySelectorAll('[data-fensterschicht] [data-thema]').length`)) >= 6, 'Handbuch: Themen im Inhalt');
  await b.taste('Escape');
  await b.taste('Escape');
  await b.warteAuf(`location.hash === '#/hof'`, 5000);
  pruefe((await hash()) === '#/hof', 'Esc führt aus der Stadt zur Übersicht');
  // Handbuch im Regal des Kontors
  await raum('5', '#/kontor');
  pruefe(await hotspot('Handbuch'), 'Hotspot „Handbuch“ im Kontor');
  pruefe((await fensterTitel()) === 'Handbuch', 'Regal im Kontor öffnet das Handbuch');
  await schliesseAlles();
}

/**
 * Zielschießen (ADR 0018) im Vorführstand `zielschiessen`: drittes Plakat am Anschlagbrett, der genannte Start
 * selbst geführt im echten Minispiel (Testmodus), Ergebnis mit dem Zielschießen.
 */
async function zielschiessenDurchlauf() {
  console.log('     Zielschießen (Vorführstand „zielschiessen“)');
  await b.gehe(`http://127.0.0.1:${port}/?demo=zielschiessen#/stadt?fenster=anschlagbrett`, 0);
  pruefe((await warteAufFenster((t) => t === 'Anschlagbrett', 5000)) === 'Anschlagbrett', 'Anschlagbrett im Vorführstand „zielschiessen“');
  const plakate = await b.auswerten(`[...document.querySelectorAll('[data-fensterschicht] [data-plakat]')].map((x) => x.dataset.disziplin)`);
  pruefe(JSON.stringify(plakate) === JSON.stringify(['schau', 'rennen', 'zielschiessen']), `drei Plakate je Liga: ${plakate.join(', ')}`);
  await foto('34-anschlagbrett-zielschiessen');
  await setzeHash('#/stadt?test=gut');
  pruefe(await klickeKnopf('Starts austragen'), 'Starts austragen (Zielschießen selbst geführt)');
  const minispiel = await b.warteAuf(`document.querySelector('[data-minispiel="zielschiessen"]') !== null`, 30000);
  pruefe(minispiel, 'Minispiel Zielschießen läuft');
  const ergebnisTitel = (t) => !!t && (t.startsWith('Siegerurkunde') || t.startsWith('Urkunde') || t.startsWith('Ergebnisse'));
  const moment = (t) => !!t && / und du: (Verbunden|Seelenband)$/.test(t);
  let titel = await warteAufFenster((t) => ergebnisTitel(t) || moment(t), 180000);
  if (moment(titel)) {
    await bindungsmoment();
    titel = await warteAufFenster(ergebnisTitel, 5000);
  }
  pruefe(ergebnisTitel(titel), `Ergebnisfenster nach dem Zielschießen: „${titel}“`);
  pruefe((await fensterText()).includes('schießen'), 'Ergebnis nennt das Zielschießen');
  await foto('35-ergebnis-zielschiessen');
  zaehler.zielschiessen++;
  await setzeHash('#/stadt');
  await schliesseAlles();
}

try {
  if (!nurZucht) await jahrDurchlauf();
  await zuchtDurchlauf();
  if (!nurZucht) await zielschiessenDurchlauf();
} catch (e) {
  fehler++;
  console.log('FEHL', e.message);
}
console.log('     Zähler:', JSON.stringify(zaehler));
if (process.env.ZAEHLER_DATEI) writeFileSync(process.env.ZAEHLER_DATEI, JSON.stringify({ seed, grafik: b.grafik, renderer: b.renderer, zaehler }));
pruefe(zaehler.zucht >= 2, `Zucht-Durchlauf: Eier entschieden und Kinderstube vermittelt (${zaehler.zucht})`);
if (!nurZucht) pruefe(zaehler.festtage >= 2, `mindestens zwei Festtage ausgetragen (${zaehler.festtage})`);
if (!nurZucht) pruefe(zaehler.selbst >= 2 && zaehler.personal >= 2, `selbst geführte (${zaehler.selbst}) und vom Personal geführte Starts (${zaehler.personal})`);
if (!nurZucht) pruefe(zaehler.minispiel >= 1, 'ein echtes Minispiel (Testmodus)');
if (!nurZucht) pruefe(zaehler.zielschiessen >= 1, 'ein Start im Zielschießen (Minispiel im Testmodus)');
if (!nurZucht) pruefe(zaehler.namen >= 1, `Schlupf mit Namensgebung (${zaehler.namen})`);
if (!nurZucht) pruefe(zaehler.ausflug >= 1 && zaehler.technik >= 1 && zaehler.schau >= 1 && zaehler.brutpflege >= 1, 'jeder besondere Tag einmal');
if (!nurZucht) pruefe(zaehler.plan >= 4, `Plan der Jahreszeit bestätigt (${zaehler.plan}×)`);
const meldungen = b.konsole.filter((z) => /error|Ausnahme/i.test(z));
pruefe(meldungen.length === 0, `keine Fehler in der Konsole${meldungen.length ? `: ${meldungen.join(' | ')}` : ''}`);
await b.schliessen();
server.beenden();
const dauer = Math.round((Date.now() - beginn) / 1000);
console.log(fehler ? `${fehler} Prüfungen fehlgeschlagen (${dauer} s)` : `Durchspiel-Test: alles grün (${dauer} s)`);
process.exit(fehler ? 1 : 0);
