/**
 * Spieler für den Durchspieltest: Zugriffe auf die App über ihre `data-…`-Haken und echte Maus- und
 * Tastaturereignisse. Gewartet wird immer auf Zustände (Haken, Titel, Text, Animationen), nie auf feste Zeiten; die
 * Millisekunden an den Funktionen sind nur Zeitgrenzen, nach denen die Prüfung den Zustand meldet, den sie vorfindet.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { AUFNAHMEN, ERGEBNIS, langsam } from './umgebung.ts';

/** Raum der Adresse (`#/box/D3?…` → `box`), als Ausdruck in der Seite. */
export const RAUM_DER_ADRESSE = `location.hash.replace(/^#\\/?/, '').split(/[/?]/)[0]`;

/** Merkt sich jede Meldung (Erfolg, Hinweis, Fehler): Sie verschwinden nach Sekunden, langsame Läufe verpassten sie sonst. */
const MELDUNGEN_MERKEN = `window.__meldungen = []; new MutationObserver(() => {
  for (const m of document.querySelectorAll('[aria-live] [role=status], [aria-live] [role=alert]')) {
    const t = m.textContent.trim();
    if (!m.__gesehen) { m.__gesehen = true; window.__meldungen.push(t); }
  }
}).observe(document, { childList: true, subtree: true });`;

const regex = (text: string): RegExp => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

export type Zustand = { raum: string | undefined; fenster: string | undefined; woche: number; beschaeftigt: boolean };

/**
 * Eine Zeitgrenze für alles, worauf die Tests warten (mit Software-Rendering länger, siehe `langsam`). Sie ist nur eine
 * Notbremse: Erfolg hängt am Zustand, nie an der Dauer. Unter Last steht die Seite auch einmal 25 s still (gemessen mit
 * SwiftShader, drei Browser auf einem Kern), deshalb keine knapperen Grenzen je Aufruf.
 */
export const NOTBREMSE_MS = 30_000;

const FENSTERKNOPF = '[data-fensterschicht] button';

export class Spieler {
  readonly page: Page;
  private readonly gemacht = new Set<string>();
  private readonly fotoZiel: string;

  constructor(page: Page, fotoZiel = join(ERGEBNIS, 'durchspiel')) {
    this.page = page;
    this.fotoZiel = fotoZiel;
  }

  /** Vor dem ersten Laden: Meldungen mitschreiben. */
  async einrichten(): Promise<void> {
    await this.page.addInitScript(MELDUNGEN_MERKEN);
  }

  /** Zeitgrenze in ms, mit Software-Rendering entsprechend länger. */
  ms(n: number): number {
    return n * langsam();
  }

  /** Öffnet eine Adresse der App und wartet, bis sie vorgeladen und eingehängt ist (Haken `data-vorladen` an <html>). */
  async gehe(adresse: string): Promise<void> {
    await this.page.goto(adresse);
    await this.page.waitForFunction(() => {
      const v = document.documentElement.dataset['vorladen'];
      if (v === 'fehler') throw new Error('Vorladen gescheitert (Ladebildschirm meldet einen Fehler)');
      return v === 'bereit' || v === 'fertig';
    }, null, { timeout: this.ms(60_000) });
  }

  auswerten<T>(ausdruck: string): Promise<T> {
    return this.page.evaluate(ausdruck) as Promise<T>;
  }

  /** Wartet, bis ein Ausdruck in der Seite wahr ist; `false` nach der Zeitgrenze. */
  async warteAuf(ausdruck: string, ms = NOTBREMSE_MS): Promise<boolean> {
    try {
      await this.page.waitForFunction(ausdruck, null, { timeout: this.ms(ms) });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Wartet, bis die Seite nach einem Ereignis ruht: zwei Bilder (Svelte-Effekte, Fokus nach `tick`) und das Ende aller
   * endlichen CSS-Animationen und Übergänge (Fenster blenden ein). Endlose Animationen (Flackern, Flammen) zählen nicht.
   * Ebenso wenig, was am Bildlauf statt an der Uhr hängt (Kopf des Ei-Fensters): Das endet nie von selbst.
   */
  async ruhe(): Promise<void> {
    await this.page.evaluate(
      (maxMs) =>
        new Promise<boolean>((ok) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const endlich = document.getAnimations().filter((a) => a.timeline === document.timeline && a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity);
              void Promise.race([Promise.all(endlich.map((a) => a.finished.catch(() => null))), new Promise((z) => setTimeout(z, maxMs))]).then(() =>
                requestAnimationFrame(() => ok(true)),
              );
            }),
          ),
        ),
      this.ms(3000),
    );
  }

  async klick(x: number, y: number): Promise<void> {
    await this.page.mouse.move(x, y);
    await this.page.mouse.down();
    await this.page.mouse.up();
    await this.ruhe();
  }

  async maus(x: number, y: number): Promise<void> {
    await this.page.mouse.move(x, y);
  }

  async taste(taste: string): Promise<void> {
    await this.page.keyboard.press(taste);
    await this.ruhe();
  }

  status(): Promise<string> {
    return this.auswerten(`document.querySelector('[data-statuszeile]')?.textContent.trim() ?? ''`);
  }

  hash(): Promise<string> {
    return this.auswerten('location.hash');
  }

  fensterTitel(): Promise<string | null> {
    return this.auswerten(`document.querySelector('[data-fensterschicht] [data-fenstertitel]')?.textContent.trim() ?? null`);
  }

  fensterText(): Promise<string> {
    return this.auswerten(`document.querySelector('[data-fensterschicht]')?.textContent ?? ''`);
  }

  zaehle(selektor: string): Promise<number> {
    return this.auswerten(`document.querySelectorAll(${JSON.stringify(selektor)}).length`);
  }

  /** Wartet, bis das oberste Fenster einen Titel hat, der `bedingung` erfüllt; liefert den letzten Titel. */
  async warteAufFenster(bedingung: (titel: string | null) => boolean, ms = NOTBREMSE_MS): Promise<string | null> {
    let titel: string | null = null;
    // nach der Zeitgrenze: den vorgefundenen Titel melden
    await abfragen(async () => bedingung((titel = await this.fensterTitel())), this.ms(ms));
    return titel;
  }

  /** Wartet, bis der Text des Fensters `teil` enthält. */
  warteAufText(teil: string, ms = NOTBREMSE_MS): Promise<boolean> {
    return this.warteAuf(`(document.querySelector('[data-fensterschicht]')?.textContent ?? '').includes(${JSON.stringify(teil)})`, ms);
  }

  /** Text aller Meldungen seit dem letzten Laden der Seite, auch verschwundener. */
  meldungsText(): Promise<string> {
    return this.auswerten(`(window.__meldungen ?? []).join(' | ')`);
  }

  async warteAufMeldung(teil: string, ms = NOTBREMSE_MS): Promise<string> {
    await this.warteAuf(`(window.__meldungen ?? []).some((m) => m.includes(${JSON.stringify(teil)}))`, ms);
    return this.meldungsText();
  }

  /** Wartet, bis alle Drachen- und Eierbilder im Fenster gemalt sind (Haken `data-bild`); `false` nach der Zeitgrenze. */
  bilderFertig(ms = NOTBREMSE_MS): Promise<boolean> {
    return this.warteAuf(`!document.querySelector('[data-fensterschicht] [data-bild="laedt"]')`, ms);
  }

  /** Sichtbare, benutzbare Elemente (CSS-Selektor, optional mit Text). */
  private benutzbar(selektor: string, text: string | null): Locator {
    const l = this.page.locator(`${selektor}:not(:disabled, [aria-disabled='true'])`).filter({ visible: true });
    return text === null ? l : l.filter({ hasText: regex(text) });
  }

  /**
   * Klickt ein Element erst, wenn die Bilder im Fenster gemalt sind (spät fertige Drachenbilder schieben sonst Knöpfe
   * weg). Playwright wartet vor dem Klick, bis das Element da, sichtbar, ruhig und nicht verdeckt ist. Kommt es nicht,
   * bricht der Test hier ab: Ein verlorener Klick fiele sonst erst Schritte später als rätselhafter Befund auf.
   */
  private async klickeElement(l: Locator): Promise<true> {
    await this.bilderFertig();
    await l.first().click({ timeout: this.ms(NOTBREMSE_MS) });
    await this.ruhe();
    return true;
  }

  /** Wie `klickeElement`, wartet aber nicht auf das Element: `false`, wenn die ruhende Seite es nicht anbietet. */
  private async klickeElementFallsDa(l: Locator): Promise<boolean> {
    await this.bilderFertig();
    await this.ruhe();
    return (await l.count()) > 0 && this.klickeElement(l);
  }

  /** Knopf mit Text im Fenster (oder nach `selektor`) per echtem Klick; fehlt er, scheitert der Test. */
  klickeKnopf(text: string, selektor = FENSTERKNOPF): Promise<true> {
    return this.klickeElement(this.benutzbar(selektor, text));
  }

  klickeSelektor(selektor: string): Promise<true> {
    return this.klickeElement(this.benutzbar(selektor, null));
  }

  /** Für Knöpfe, die es je nach Spielstand nicht gibt: `false` statt eines Fehlers. */
  klickeKnopfFallsDa(text: string, selektor = FENSTERKNOPF): Promise<boolean> {
    return this.klickeElementFallsDa(this.benutzbar(selektor, text));
  }

  klickeSelektorFallsDa(selektor: string): Promise<boolean> {
    return this.klickeElementFallsDa(this.benutzbar(selektor, null));
  }

  /** Bühnenpunkt (Bühnenpixel 1600 × 900) → Bildschirmpunkt. */
  bildschirm(x: number, y: number): Promise<[number, number]> {
    return this.auswerten(`(() => { const r = document.querySelector('[data-buehne]').getBoundingClientRect(); return [r.left + ${x} / 1600 * r.width, r.top + ${y} / 900 * r.height]; })()`);
  }

  async klickeBuehne(x: number, y: number): Promise<void> {
    const [sx, sy] = await this.bildschirm(x, y);
    await this.klick(sx, sy);
  }

  async ueber(x: number, y: number): Promise<void> {
    const [sx, sy] = await this.bildschirm(x, y);
    await this.maus(sx - 3, sy);
    await this.maus(sx, sy);
    await this.ruhe();
  }

  /** Wartet, bis die App den Raum der Adresse zeigt und alle Hotspots treffbar sind (Masken geladen, Figuren gezeichnet). */
  async raumBereit(ms = NOTBREMSE_MS): Promise<boolean> {
    return this.warteAuf(`(() => { const s = document.querySelector('[data-raum]'); const bu = document.querySelector('[data-bereit]');
      return !!s && s.dataset.raum === ${RAUM_DER_ADRESSE} && bu?.dataset.bereit === 'ja'; })()`, ms);
  }

  /** Setzt die Adresse und wartet, bis die App sie übernommen hat (hashchange). */
  async setzeHash(ziel: string): Promise<void> {
    await this.auswerten(`new Promise((ok) => { if (location.hash === ${JSON.stringify(ziel)}) return ok(true); addEventListener('hashchange', () => ok(true), { once: true }); location.hash = ${JSON.stringify(ziel)}; })`);
    await this.ruhe();
  }

  /** Sucht im Rahmen eines Objekts der Bühne einen Punkt, an dem die Statuszeile `text` zeigt (Alphamaske!), in Bühnenpixeln. */
  async treffer(id: string, text: string): Promise<[number, number] | null> {
    await this.raumBereit();
    const r = await this.auswerten<number[] | null>(`(() => { const bu = document.querySelector('[data-buehne]'); const o = bu?.querySelector('[data-id=${JSON.stringify(id)}]'); if (!o) return null; const b = bu.getBoundingClientRect(); const r = o.getBoundingClientRect(); return [(r.left - b.left) / b.width * 1600, (r.top - b.top) / b.height * 900, r.width / b.width * 1600, r.height / b.height * 900]; })()`);
    if (!r) return null;
    const [x, y, b, h] = r as [number, number, number, number];
    for (const fy of [0.6, 0.5, 0.7, 0.4, 0.8, 0.3]) {
      for (const fx of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
        const p: [number, number] = [x + fx * b, y + fy * h];
        await this.ueber(p[0], p[1]);
        if ((await this.status()).includes(text)) return p;
      }
    }
    return null;
  }

  /** Hotspot über die Liste für Tastatur und Bildschirmleser auslösen (Fokus + Aktivieren wie mit Enter). */
  async hotspot(text: string): Promise<true> {
    const knopf = `[...document.querySelectorAll('nav[aria-label^="Dinge im Raum"] button')].find((x) => x.textContent.includes(${JSON.stringify(text)}))`;
    if (!(await this.warteAuf(`!!${knopf}`))) throw new Error(`Hotspot „${text}“ fehlt im Raum ${await this.hash()}`);
    await this.auswerten(`(() => { const k = ${knopf}; k.focus(); k.click(); })()`);
    await this.ruhe();
    return true;
  }

  /** Erste Figur einer Art (`drache`, `ei`) auf der Bühne. */
  ersteFigur(art: string): Promise<string | null> {
    return this.auswerten(`document.querySelector('[data-buehne] [data-figur=${JSON.stringify(art)}]')?.dataset.id ?? null`);
  }

  datum(): Promise<string> {
    return this.auswerten(`(() => { const [j, w] = (document.querySelector('[data-datum]')?.dataset.datum ?? '0:0').split(':'); return 'Woche ' + w + ' · Jahr ' + j; })()`);
  }

  async jahr(): Promise<number> {
    return Number(/Jahr (\d+)/.exec(await this.datum())?.[1] ?? 0);
  }

  async wocheImJahr(): Promise<number> {
    return Number(/Woche (\d+)/.exec(await this.datum())?.[1] ?? 0);
  }

  /** Übrige besondere Tage der Jahreszeit (Leiste). */
  tageUebrig(): Promise<number> {
    return this.auswerten(`Number(document.querySelector('[data-tage-uebrig]')?.dataset.tageUebrig ?? -1)`);
  }

  /** Zustand der App aus den Haken am Spiel. */
  zustand(): Promise<Zustand> {
    return this.auswerten(`(() => { const s = document.querySelector('[data-raum]')?.dataset ?? {}; return { raum: s.raum, fenster: s.fenster, woche: Number(s.woche), beschaeftigt: s.beschaeftigt === 'ja' }; })()`);
  }

  async klickeKreuz(): Promise<void> {
    await this.page.locator('[data-fensterschicht]').getByRole('button', { name: 'Schließen (Esc)' }).click();
    await this.ruhe();
  }

  /** Klick auf die abgedunkelte Bühne neben dem Fenster. */
  async klickeDaneben(): Promise<void> {
    await this.page.locator('[data-fensterschicht]').click({ position: { x: 4, y: 4 } });
    await this.ruhe();
  }

  /** Schließt Fenster mit Escape, bis keins mehr offen ist (die Rückfrage „Weiter?“ bleibt). */
  async schliesseAlles(): Promise<void> {
    for (let i = 0; i < 6; i++) {
      const titel = await this.fensterTitel();
      if (titel === null || titel.includes('Weiter')) break;
      await this.taste('Escape');
      // Kurze Grenze mit Absicht: Unter dem geschlossenen kann ein Fenster mit demselben Titel liegen
      await this.warteAufFenster((t) => t !== titel, 2000);
    }
  }

  /** Foto zum Ansehen unter `screenshots/durchspiel/<name>.jpg` – nur mit `AUFNAHMEN=1`, jedes nur einmal. */
  async foto(name: string): Promise<void> {
    if (!AUFNAHMEN || this.gemacht.has(name)) return;
    this.gemacht.add(name);
    await this.bilderFertig(5000);
    await this.auswerten(`document.fonts.ready.then(() => true)`);
    await this.ruhe();
    mkdirSync(this.fotoZiel, { recursive: true });
    await this.page.screenshot({ path: join(this.fotoZiel, `${name}.jpg`), type: 'jpeg', quality: 84 });
  }

  hatFoto(name: string): boolean {
    return this.gemacht.has(name);
  }
}

/** Fragt `pruefe` im Takt ab (wie `expect.poll`), bis es wahr ist; `false` nach `ms` statt eines Fehlers. */
export async function abfragen(pruefe: () => Promise<boolean>, ms: number): Promise<boolean> {
  const ende = Date.now() + ms;
  if (await pruefe()) return true;
  while (Date.now() < ende) {
    await new Promise((ok) => setTimeout(ok, 100));
    if (await pruefe()) return true;
  }
  return false;
}
