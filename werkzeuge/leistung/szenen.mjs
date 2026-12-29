/**
 * Feste Szenen der Leistungsmessung. Jede Szene öffnet eine Adresse (Vorführstand oder Seed, also immer derselbe Stand)
 * und hat Schritte: Ein Schritt tut etwas (Raum wechseln, Fenster öffnen, „Weiter“) und gilt als fertig, wenn die Seite
 * ruht (`ruhig`), oder er misst eine feste Zeit (Ruhezustand, Minispiel). Gewartet wird auf die Haken der App.
 */

const SEED = 2611;

/** Seite ruht: Raum der Adresse gezeigt und treffbar, keine Bilder in Arbeit, nichts beschäftigt, endliche Animationen fertig. */
export const BEREIT = `(() => {
  const s = document.querySelector('[data-raum]');
  const raum = location.hash.replace(/^#\\/?/, '').split(/[/?]/)[0] || 'hof';
  if (raum !== 'minispiele') {
    if (!s || s.dataset.raum !== raum || s.dataset.beschaeftigt === 'ja') return false;
    const bu = document.querySelector('[data-bereit]');
    if (bu && bu.dataset.bereit !== 'ja') return false;
  }
  if (document.querySelector('[data-bild="laedt"]')) return false;
  return !document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity);
})()`;

const hash = (h) => async (page) => {
  await page.evaluate((ziel) => new Promise((ok) => {
    if (location.hash === ziel) return ok(true);
    addEventListener('hashchange', () => ok(true), { once: true });
    location.hash = ziel;
  }), h);
};

const taste = (t) => async (page) => page.keyboard.press(t);

/** Hotspot über die Liste für Tastatur und Bildschirmleser auslösen (wie `Spieler.hotspot` der Prüfungen). */
const hotspot = (text) => async (page) => {
  const ok = await page.evaluate((t) => {
    const k = [...document.querySelectorAll('nav[aria-label^="Dinge im Raum"] button')].find((x) => x.textContent.includes(t));
    if (!k) return false;
    k.focus();
    k.click();
    return true;
  }, text);
  if (!ok) throw new Error(`Hotspot „${text}“ nicht gefunden`);
};

/** Bedingungen, ab denen ein Schritt sichtbar begonnen hat (vorher gilt „bereit“ nicht). */
const fensterOffen = (art) => `document.querySelector('[data-raum]')?.dataset.fenster === '${art}' && !!document.querySelector('[data-fensterschicht] [data-fenstertitel]')`;
const FENSTER_ZU = `!document.querySelector('[data-fensterschicht] [data-fenstertitel]')`;

/** „Weiter“ (eine Woche oder bis zum Halt); fragt das Spiel nach, wird bestätigt. Fertig, wenn die Zeit gelaufen ist. */
const weiter = (welcher) => async (page) => {
  // offene Fenster (Halt, Bericht) erst schließen
  for (let i = 0; i < 8 && (await page.evaluate(() => !!document.querySelector('[data-fensterschicht] [data-fenstertitel]'))); i++) {
    await page.keyboard.press('Escape');
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
  }
  const vorher = await page.evaluate(() => Number(document.querySelector('[data-raum]')?.dataset.woche));
  await page.locator(`[data-weiter="${welcher}"]`).click();
  const gelaufen = (v) => {
    const s = document.querySelector('[data-raum]')?.dataset ?? {};
    return s.beschaeftigt === 'nein' && (s.fenster === 'weiterFragen' || Number(s.woche) !== v);
  };
  await page.waitForFunction(gelaufen, vorher, { timeout: 120_000 });
  if (await page.evaluate(() => document.querySelector('[data-raum]')?.dataset.fenster === 'weiterFragen')) {
    const knopf = page.locator('[data-fensterschicht] button').filter({ hasText: /Bestätigen, weiter|Trotzdem weiter/ }).first();
    await knopf.click();
    await page.waitForFunction((v) => {
      const s = document.querySelector('[data-raum]')?.dataset ?? {};
      return s.beschaeftigt === 'nein' && Number(s.woche) !== v;
    }, vorher, { timeout: 120_000 });
  }
};

/**
 * Ein Fenster mit vielen fremden Drachen nach `sekunden` Leerlauf im Raum öffnen (Stand `zucht`): misst, was das
 * Vorrechnen im Leerlauf (Muster der Drachen des Stands) dem Öffnen erspart.
 */
const nachLeerlauf = (raum, hotspotText, art, sekunden) => ({
  adresse: `/?demo=zucht#/${raum}`,
  schritte: [
    { name: 'leerlauf', dauerMs: sekunden * 1000 },
    { name: art, bis: fensterOffen(art), tun: hotspot(hotspotText) },
  ],
});

/**
 * Szenen: `adresse` (ohne Host), `schritte` mit `name` und `tun` (danach bis zur Ruhe gemessen) oder `dauerMs` (feste
 * Zeit, danach Kennzahlen je Sekunde); `bis`: Ausdruck, der wahr sein muss, bevor „bereit“ zählt. `kalt`: Der Start selbst wird gemessen (frischer Browser, Netzprotokoll).
 */
export const SZENEN = {
  kaltstart: { adresse: `/?seed=${SEED}#/hof`, kalt: true, schritte: [] },
  raumwechsel: {
    adresse: '/?demo=ausgebaut#/hof',
    schritte: [
      { name: 'stall', tun: hash('#/stall') },
      { name: 'box', tun: hash('#/box/D3') },
      { name: 'bruthaus', tun: hash('#/bruthaus') },
      { name: 'kontor', tun: hash('#/kontor') },
      { name: 'stadt', tun: hash('#/stadt') },
      { name: 'zurueck-stall', tun: hash('#/stall') },
    ],
  },
  // wie `fenster`, danach 30 s Ruhe: Was gibt Chromium von sich aus wieder frei (Caches im GPU-Prozess)?
  get 'fenster-ruhe'() {
    return { ...this.fenster, schritte: [...this.fenster.schritte, { name: 'ruhe', dauerMs: 30_000 }] };
  },
  fenster: {
    // Fenster über die Hotspot-Liste öffnen (`?fenster=` wirkt nur beim Laden der Seite)
    adresse: '/?demo=zucht#/box/D3',
    schritte: [
      { name: 'steckbrief', bis: fensterOffen('steckbrief'), tun: hotspot('Steckbrief von') },
      { name: 'schliessen', bis: FENSTER_ZU, tun: taste('Escape') },
      { name: 'kontor', tun: hash('#/kontor') },
      { name: 'zuchtbuch', bis: fensterOffen('zuchtbuch'), tun: hotspot('Zuchtbuch:') },
      { name: 'schliessen2', bis: FENSTER_ZU, tun: taste('Escape') },
      { name: 'stadt', tun: hash('#/stadt') },
      { name: 'anschlagbrett', bis: fensterOffen('anschlagbrett'), tun: hotspot('Anschlagbrett:') },
      { name: 'schliessen3', bis: FENSTER_ZU, tun: taste('Escape') },
      { name: 'bruthaus', tun: hash('#/bruthaus') },
      { name: 'paarungsbuch', bis: fensterOffen('paarung'), tun: hotspot('Paarungsbuch') },
    ],
  },
  weiter: {
    adresse: '/?demo=ausgebaut#/hof',
    schritte: [
      { name: 'eine-woche', tun: weiter('eine-woche') },
      { name: 'bis-halt', tun: weiter('bis-halt') },
    ],
  },
  'zuchtbuch-5s': nachLeerlauf('kontor', 'Zuchtbuch:', 'zuchtbuch', 5),
  'zuchtbuch-30s': nachLeerlauf('kontor', 'Zuchtbuch:', 'zuchtbuch', 30),
  'paarungsbuch-5s': nachLeerlauf('bruthaus', 'Paarungsbuch', 'paarung', 5),
  'paarungsbuch-30s': nachLeerlauf('bruthaus', 'Paarungsbuch', 'paarung', 30),
  'ruhe-stall': { adresse: '/?demo=ausgebaut#/stall', schritte: [{ name: 'ruhe', dauerMs: 10_000 }] },
  // Box im Stand `zucht` gleich nach dem Start (der Drache bewegt sich): Bildrate, während Muster vorgerechnet werden
  'ruhe-box-zucht': { adresse: '/?demo=zucht#/box/D3', schritte: [{ name: 'ruhe', dauerMs: 10_000 }] },
  'ruhe-fenster': { adresse: '/?demo=ausgebaut#/box/D3?fenster=steckbrief:D3', schritte: [{ name: 'ruhe', dauerMs: 10_000 }] },
  rennen: { adresse: '/?demo=ausgebaut#/minispiele?spiel=rennen&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  schau: { adresse: '/?demo=ausgebaut#/minispiele?spiel=schau&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  zielschiessen: { adresse: '/?demo=ausgebaut#/minispiele?spiel=scheiben&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  // Feldrennen mit acht Startern (Referenzdrachen über `feld=8` der Entwicklerseite): acht Papierfiguren je Bild
  feldrennen: { adresse: '/?demo=ausgebaut#/minispiele?spiel=rennen&test=gut&feld=8&seed=3', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  bodenrennen: { adresse: '/?demo=ausgebaut#/minispiele?spiel=bodenrennen&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  kampf: { adresse: '/?demo=ausgebaut#/minispiele?spiel=kampf&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  // Echtzeit-Kampf (K. o.), ADR 0061
  'kampf-ko': { adresse: '/?demo=ausgebaut#/minispiele?spiel=kampf-ko&test=gut', schritte: [{ name: 'laufend', dauerMs: 10_000, warteAuf: 'canvas' }] },
  // Händlerhof: mehrere bewegte Drachen im Raum
  'ruhe-haendlerhof': { adresse: '/?demo=ausgebaut#/haendlerhof', schritte: [{ name: 'ruhe', dauerMs: 10_000 }] },
  // volle Räume: Stall auf Stufe 3, Trophäenzimmer mit mehr Stücken, als ins Regal passen
  'ruhe-stall-3': { adresse: '/?demo=ausgebaut&stufen=stall:3#/stall', schritte: [{ name: 'ruhe', dauerMs: 10_000 }] },
  trophaeenzimmer: { adresse: '/?demo=trophaeenzimmer&trophaeen=viele#/kontor', schritte: [{ name: 'betreten', tun: hash('#/trophaeenzimmer') }, { name: 'ruhe', dauerMs: 5_000 }] },
  trainingsplatz: { adresse: '/?demo=trainingsplatz#/hof', schritte: [{ name: 'betreten', tun: hash('#/trainingsplatz') }] },
};
