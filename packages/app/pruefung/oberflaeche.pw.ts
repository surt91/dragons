/**
 * Oberflächenprüfung im Stil „Zuchtbuch“ (Arbeitspaket 6): je Fenster oder Zustand (`oberflaeche/fenster.ts`) ein
 * Test. Er öffnet die Adresse im Vorführstand, nimmt sie normal und mit großer Schrift auf und prüft dabei Linien durch
 * Schrift, Mauszeiger, Bühne, Buch und Fensterkörper (`oberflaeche/messen.ts`) und den Kontrast nach WCAG
 * (`oberflaeche/kontrast.ts`). Rot heißt „etwas Neues“: gewollte Abweichungen stehen in `ERWARTET` und zählen nicht; tritt
 * einer nicht mehr auf, nennt der Bericht einen Hinweis (dann den Eintrag löschen).
 *
 * Die Bilder (`screenshots/fenster/<name>.jpg`, `-gross.jpg`) braucht die Prüfung als Beleg der Befunde und für den
 * Kontrast; je Fenster liegt der Prüfbericht in `screenshots/fenster/pruefung/<name>.json` (für `fotos_ablegen.py`).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { ERWARTET, FENSTER, type Erwartet, type Optionen } from './oberflaeche/fenster.ts';
import { KONTRAST_GRENZE, type Kontrastzeile, type Textzeile, kontrastInDerSeite } from './oberflaeche/kontrast.ts';
import { MIT_TEXT, OHNE_TEXT, PRUEFEN } from './oberflaeche/messen.ts';
import { Spieler, abfragen } from './spieler.ts';
import { BASIS, ERGEBNIS } from './umgebung.ts';

const ZIEL = join(ERGEBNIS, 'fenster');

/** Arten von Befunden (Schlüssel der Messung) und ihr Name im Bericht. */
const ARTEN = {
  verstoesse: 'Linien durch Schrift',
  lineatur: 'Lineatur-Bilder',
  zeiger: 'Systemzeiger',
  verdeckt: 'verdeckt',
  ueberdeckt: 'überdeckt',
  falz: 'über den Falz',
  abgeschnitten: 'abgeschnitten',
  pfeilFehler: 'Pfeile ohne Panorama',
  einzug: 'Einzug',
  angeschnitten: 'angeschnittene Zeilen',
  halbleer: 'Leere über der Unterkante',
  mehrfachRot: 'mehr als ein roter Knopf',
} as const;
type Art = keyof typeof ARTEN;
type Befund = { el?: string; textPfad?: string; [schluessel: string]: unknown };
type Messung = Record<Art, Befund[]> & { texte: Textzeile[]; linien: number; fenster: unknown[]; titel: string | null };

// Bekannte, harmlose Meldungen der Konsole (Svelte-Hinweis, Grafiktreiber). Ohne Spur (Trace): Beleg eines Befunds
// sind die Bilder und der Prüfbericht; die Spuren aller Tests (mit jedem geladenen Bild) füllten sonst den Temp-Ordner.
test.use({ konsoleIgnorieren: /Download the Svelte|GPU stall|WebGL/, trace: 'off' });

/** Element am Ende des Pfads eines Befunds (Tag), für den Abgleich mit ERWARTET. */
const endTag = (v: Befund): string | undefined => (v.el ?? v.textPfad ?? '').split(' > ').at(-1)?.split(/[.:\s]/)[0];

/**
 * Wartet, bis die Seite für ein Foto steht: Schriften und Bilder geladen, keine Drachenbilder mehr in Arbeit, alle
 * Hotspots der Bühne bereit (`data-bereit`) und die Lage (Höhe der Seite und des Fensters, Zahl der Elemente) über
 * zwei Prüfungen gleich. Liefert `null`, wenn das innerhalb der Zeitgrenze gelang, sonst was zuletzt fehlte.
 */
async function bereitFuerFoto(s: Spieler, ms = 20000): Promise<string | null> {
  let vorher: string | null = null;
  let gleich = 0;
  let fehlt = '';
  const ok = await abfragen(async () => {
    await s.ruhe();
    const z = await s.page.evaluate(() => {
      const f = document.querySelector('[data-fensterschicht]');
      const offen = {
        schriften: document.fonts.status === 'loaded' ? 0 : 1,
        bilder: [...document.images].filter((i) => !i.complete).length,
        gemalt: document.querySelectorAll('[data-bild="laedt"]').length,
        beschaeftigt: document.querySelectorAll('[aria-busy=true]').length,
        buehne: ((document.querySelector('[data-bereit]') as HTMLElement | null)?.dataset['bereit'] ?? 'ja') === 'ja' ? 0 : 1,
      };
      return {
        offen,
        zeichen: [document.documentElement.scrollHeight, f?.getBoundingClientRect().height ?? 0, f?.querySelectorAll('*').length ?? 0, f?.textContent?.length ?? 0].join(':'),
      };
    });
    const fertig = Object.values(z.offen).every((n) => n === 0);
    fehlt = fertig ? (z.zeichen === vorher ? '' : `Lage wechselt (${vorher} → ${z.zeichen})`)
      : Object.entries(z.offen).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', ');
    gleich = fertig && z.zeichen === vorher ? gleich + 1 : 0;
    vorher = z.zeichen;
    return gleich >= 2;
  }, s.ms(ms));
  return ok ? null : fehlt;
}

/** Bildlauf eines scrollenden Bereichs steht (weiches Scrollen nach dem Mausrad): zwei gleiche Lagen nacheinander. */
async function bildlaufSteht(s: Spieler, selektor: string): Promise<boolean> {
  let vorher = -1;
  return abfragen(async () => {
    await s.ruhe();
    const jetzt = await s.page.evaluate((sel) => document.querySelector(sel)?.closest('[data-schnitt]')?.scrollTop ?? 0, selektor);
    const steht = jetzt === vorher;
    vorher = jetzt;
    return steht;
  }, s.ms(5000));
}

/** Stellt die Lage her, die ein Eintrag verlangt (Minispiel am Halt, aufgeklappt, gewählt, gerollt, fokussiert). */
async function lageHerstellen(s: Spieler, page: Page, name: string, optionen: Optionen, erstesMal: boolean): Promise<void> {
  if (optionen.minispiel) {
    // Minispiele laufen in Echtzeit: warten, bis das Spiel beim Halt (`halt=<s>` nach dem Countdown) steht
    await expect(page.locator('[data-minispiel][data-angehalten="ja"]'), `${name}: Minispiel steht beim Halt`).toBeVisible({ timeout: s.ms(60_000) });
    await s.ruhe();
  }
  if (optionen.klick && erstesMal) {
    // ein Klick wie ein Spieler (Mitte des Elements), z. B. Reiter wechseln, Leiste der Truhe öffnen oder ein Stück
    // wählen; nur beim ersten Bild (ein zweiter Klick schlösse eine Leiste wieder)
    for (const k of typeof optionen.klick === 'string' ? [optionen.klick] : optionen.klick) {
      await page.locator(k).first().click({ force: true });
      await s.warteAuf(`!document.querySelector('[data-bild="laedt"]')`, 90_000);
      await s.ruhe();
    }
  }
  if (optionen.aufklappen) {
    // eingeklappte Abschnitte öffnen (z. B. die Rangliste eines Ergebnisses)
    await page.evaluate((sel) => document.querySelectorAll<HTMLDetailsElement>(sel).forEach((d) => (d.open = true)), optionen.aufklappen);
    await s.ruhe();
  }
  if (optionen.waehle) {
    // eine oder mehrere Auswahlen setzen, als hätte der Spieler sie getroffen (z. B. den Drachen am Plakat)
    const liste = typeof optionen.waehle[0] === 'string' ? [optionen.waehle as readonly [string, string]] : optionen.waehle as readonly (readonly [string, string])[];
    for (const [sel, wert] of liste) {
      const ok = await page.evaluate(([sel, wert]) => {
        const e = document.querySelector<HTMLSelectElement>(sel);
        if (!e || ![...e.options].some((o) => o.value === wert)) return false;
        e.value = wert;
        e.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }, [sel, wert] as const);
      expect(ok, `${name}: Auswahl ${sel} = ${wert} (Vorführstand geändert?)`).toBe(true);
      // Eine neue Auswahl kann neue Drachenbilder anstoßen (Art in der Gründerwerkstatt): erst messen, wenn sie gezeichnet sind
      await s.warteAuf(`!document.querySelector('[data-bild="laedt"]')`, 90_000);
      await s.ruhe();
    }
  }
  if (optionen.zeige) {
    // eine Stelle weiter unten im Fenster in den Blick rollen – mit dem Mausrad wie ein Spieler; dann warten, bis der
    // Bildlauf steht
    const weg = await page.evaluate((sel) => {
      const e = document.querySelector(sel);
      const k = e?.closest('[data-schnitt]');
      if (!e || !k) return null;
      const r = e.getBoundingClientRect();
      const q = k.getBoundingClientRect();
      return [(q.left + q.right) / 2, (q.top + q.bottom) / 2, (r.top + r.bottom) / 2 - (q.top + q.bottom) / 2] as const;
    }, optionen.zeige);
    expect(weg, `${name}: ${optionen.zeige} (Vorführstand geändert?)`).not.toBeNull();
    await page.mouse.move(weg![0], weg![1]);
    await page.mouse.wheel(0, weg![2]);
    await bildlaufSteht(s, optionen.zeige);
  }
  if (optionen.fokus) {
    // zeigen (Maus darüber) und fokussieren: Zettel mit dem Namen und Statuszeile
    const r = await page.evaluate((sel) => {
      const e = document.querySelector<HTMLElement>(sel);
      e?.focus({ focusVisible: true } as FocusOptions);
      const q = e?.getBoundingClientRect();
      return q ? ([q.left + q.width / 2, q.top + q.height / 2] as const) : null;
    }, optionen.fokus);
    if (r) await page.mouse.move(r[0], r[1]);
    await s.ruhe();
  }
}

for (const [name, adresse, groesse, optionen = {}] of FENSTER) {
  const [breite, hoehe]: [number, number] = groesse ?? [1600, 900];
  test(name, async ({ page }) => {
    const s = new Spieler(page);
    // Kein Fenster holt beim Ansehen etwas von einem anderen Server (Atelier: Bildserver)
    const fremd = new Set<string>();
    page.on('request', (r) => {
      if (/^(https?|wss?):/.test(r.url()) && new URL(r.url()).origin !== BASIS) fremd.add(new URL(r.url()).origin);
    });
    await page.setViewportSize({ width: breite, height: hoehe });
    const [suche, hash] = adresse.split('#');
    await s.gehe(`/${suche}#${hash}`);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    // warten, bis alle Drachenbilder gezeichnet sind; wie lange das dauerte, steht im Bericht, wenn es auffällt
    const malStart = Date.now();
    const gemalt = await s.warteAuf(`!document.querySelector('[data-bild="laedt"]')`, 90_000);
    const malDauer = (Date.now() - malStart) / 1000;
    if (!gemalt || malDauer > 20) test.info().annotations.push({ type: 'Zeichnen', description: `Drachenbilder ${gemalt ? 'gezeichnet' : 'NICHT gezeichnet'} nach ${malDauer.toFixed(0)} s` });
    const unruhe = await bereitFuerFoto(s);
    if (unruhe !== null) test.info().annotations.push({ type: 'Ruhe', description: `Seite nach 20 s nicht ruhig: ${unruhe}` });

    const eintrag: Record<string, unknown> = {};
    const befunde: string[] = [];
    const erwartet: string[] = [];
    const getroffen = new Set<Erwartet>();
    const aufnahmen: string[] = [];
    mkdirSync(ZIEL, { recursive: true });
    for (const gross of optionen.gross !== false ? [false, true] : [false]) {
      const datei = `${name}${gross ? '-gross' : ''}`;
      aufnahmen.push(datei);
      await test.step(gross ? 'große Schrift' : 'normale Schrift', async () => {
        await page.evaluate((g) => (document.documentElement.dataset['schrift'] = g ? 'gross' : 'normal'), gross);
        // Große Schrift: Bücher wie das Zuchtbuch bauen ihre Seiten neu auf; gewartet wird, bis Schriften, Bilder und Lage stehen
        await page.evaluate(() => document.fonts.ready.then(() => true));
        if (gross) {
          const unruhe = await bereitFuerFoto(s);
          if (unruhe !== null) test.info().annotations.push({ type: 'Ruhe', description: `große Schrift nach 20 s nicht ruhig: ${unruhe}` });
        }
        else await s.ruhe();
        await lageHerstellen(s, page, name, optionen, !gross);
        await page.screenshot({ path: join(ZIEL, `${datei}.jpg`), type: 'jpeg', quality: 84 });
        const p = (await page.evaluate(PRUEFEN)) as Messung;
        await page.evaluate(OHNE_TEXT);
        await s.ruhe();
        const grund = await page.screenshot({ type: 'png' });
        await page.evaluate(MIT_TEXT);
        const kontrast: Kontrastzeile[] = await page.evaluate(kontrastInDerSeite, { bild: `data:image/png;base64,${grund.toString('base64')}`, texte: p.texte });

        for (const [art, text] of Object.entries(ARTEN) as [Art, string][]) {
          const neu: Befund[] = [];
          for (const v of p[art] ?? []) {
            const e = ERWARTET.find((x) => x.aufnahme === datei && x.art === art && (!x.wo || endTag(v) === x.wo));
            if (e) getroffen.add(e);
            else neu.push(v);
          }
          if ((p[art]?.length ?? 0) > neu.length) erwartet.push(`${datei}: ${p[art].length - neu.length} × ${text}`);
          if (neu.length) befunde.push(`${datei}: ${neu.length} × ${text} – ${JSON.stringify(neu.slice(0, 3))}`);
        }
        const unter = kontrast.filter((z) => !z.gesperrt && z.kontrast < KONTRAST_GRENZE).sort((a, b) => a.kontrast - b.kontrast);
        if (unter.length) befunde.push(`${datei}: ${unter.length} × Kontrast unter 4,5 : 1 – ${unter.slice(0, 3).map((z) => `${z.kontrast.toFixed(2)} „${z.text.slice(0, 30)}“ ${z.farbe} · ${z.pfad.slice(-50)}`).join('; ')}`);
        const kontrastMin = Math.min(...kontrast.filter((z) => !z.gesperrt).map((z) => z.kontrast));
        eintrag[gross ? 'gross' : 'normal'] = {
          titel: p.titel, adresse, linien: p.linien, durchSchrift: p.verstoesse, lineaturBilder: p.lineatur, systemzeiger: p.zeiger,
          verdeckt: p.verdeckt, ueberdeckt: p.ueberdeckt, falz: p.falz, abgeschnitten: p.abgeschnitten, pfeilFehler: p.pfeilFehler,
          einzug: p.einzug, angeschnitten: p.angeschnitten, halbleer: p.halbleer, mehrfachRot: p.mehrfachRot, fenster: p.fenster,
          kontrastMin: Number.isFinite(kontrastMin) ? kontrastMin : null, kontrast,
        };
      });
    }
    mkdirSync(join(ZIEL, 'pruefung'), { recursive: true });
    writeFileSync(join(ZIEL, 'pruefung', `${name}.json`), JSON.stringify(eintrag, null, 1));

    for (const z of erwartet) test.info().annotations.push({ type: 'Erwartet', description: z });
    for (const e of ERWARTET.filter((e) => aufnahmen.includes(e.aufnahme) && !getroffen.has(e))) {
      test.info().annotations.push({ type: 'Hinweis', description: `erwarteter Befund tritt nicht mehr auf: ${e.aufnahme} (${ARTEN[e.art as Art] ?? e.art}, ${e.datum}) – Eintrag in ERWARTET löschen` });
    }
    expect.soft([...fremd], 'keine Verbindung zu einem anderen Server').toEqual([]);
    for (const b of befunde) expect.soft(false, b).toBe(true);
  });
}
