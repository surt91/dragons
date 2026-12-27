/**
 * Zurück und Vor im Browser (navigation.svelte.ts mit dem Fensterstapel aus oberflaeche.svelte.ts), gegen eine
 * nachgebaute Historie. Dass echte Browser sich so verhalten, prüft der Durchspieltest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Browserverlauf } from './browserverlauf.ts';

let browser: Browserverlauf;
let oberflaeche: typeof import('../src/lib/oberflaeche.svelte.ts').oberflaeche;
let navigation: typeof import('../src/lib/navigation.svelte.ts').navigation;

async function lade(): Promise<void> {
  vi.resetModules();
  ({ navigation } = await import('../src/lib/navigation.svelte.ts'));
  ({ oberflaeche } = await import('../src/lib/oberflaeche.svelte.ts'));
}

const lage = (): [string, string[]] => [navigation.route.pfad, oberflaeche.fenster.map((f) => f.art)];

/** Zurück im Browser; danach stimmt die Route mit der Adresse überein. */
function zurueck(mal = 1): [string, string[]] {
  for (let i = 0; i < mal; i++) browser.druecke(-1);
  expect(browser.adresse).toBe(`#/${navigation.route.pfad}`);
  return lage();
}

beforeEach(async () => {
  browser = new Browserverlauf('#/hof');
  vi.stubGlobal('$state', Object.assign(<T>(v: T): T => v, { raw: <T>(v: T): T => v }));
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  for (const [k, v] of Object.entries(browser.globale)) vi.stubGlobal(k, v);
  await lade();
});
afterEach(() => vi.unstubAllGlobals());

describe('Zurück im Browser', () => {
  it('schließt von zwei Fenstern erst das obere, dann das untere, und wechselt erst danach den Raum', () => {
    oberflaeche.betrete('stall');
    oberflaeche.oeffne({ art: 'zuchtbuch' });
    oberflaeche.oeffne({ art: 'handbuch' });
    expect(zurueck()).toEqual(['stall', ['zuchtbuch']]);
    expect(zurueck()).toEqual(['stall', []]);
    expect(zurueck()).toEqual(['hof', []]);
    expect(browser.verlassen).toBe(false);
    zurueck();
    expect(browser.verlassen).toBe(true);
  });

  it('kennt nach × keinen toten Eintrag: ein Zurück wechselt den Raum, wie viele Fenster auch offen waren', () => {
    oberflaeche.betrete('stall');
    for (const art of ['post', 'kalender', 'finanzen'] as const) oberflaeche.oeffne({ art });
    for (let i = 0; i < 3; i++) oberflaeche.schliesseOberstes();
    expect(browser.adresse).toBe('#/stall');
    expect(zurueck()).toEqual(['hof', []]);
    // und Vor führt genauso in einem Zug zurück, ohne ein Fenster zu öffnen
    browser.druecke(1);
    expect(lage()).toEqual(['stall', []]);
  });

  it('ein Raumwechsel aus einem Fenster tritt an die Stelle seines Eintrags', () => {
    oberflaeche.oeffne({ art: 'menue' });
    oberflaeche.gehe({ raum: 'stadt', fenster: { art: 'anschlagbrett' } });
    expect(browser.eintraege.map((e) => e.hash)).toEqual(['#/hof', '#/stadt', '#/stadt']);
    expect(zurueck()).toEqual(['stadt', []]);
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('auch aus zwei Fenstern braucht der Weg zurück nur einen Schritt je Raum', () => {
    oberflaeche.oeffne({ art: 'menue' });
    oberflaeche.oeffne({ art: 'post' });
    oberflaeche.betrete('stadt');
    expect(zurueck()).toEqual(['hof', []]);
    browser.druecke(1);
    expect(lage()).toEqual(['stadt', []]);
    zurueck(2);
    expect(browser.verlassen).toBe(true);
  });

  it('fragt bei einem Entwurf nach, und noch einmal Zurück heißt „weiter bearbeiten“', () => {
    oberflaeche.betrete('stall');
    oberflaeche.oeffne({ art: 'plaene' });
    const ab = oberflaeche.meldeEntwurf(() => true);
    expect(zurueck()).toEqual(['stall', ['plaene']]);
    expect(oberflaeche.verwerfenFrage).not.toBeNull();
    expect(zurueck()).toEqual(['stall', ['plaene']]);
    expect(oberflaeche.verwerfenFrage).toBeNull();
    zurueck();
    oberflaeche.verwerfeEntwurf();
    ab();
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('geht den Schließweg des Fensters: Das nächste Fenster und der Raum, in den er führt, stimmen', () => {
    oberflaeche.betrete('stall');
    oberflaeche.oeffne({ art: 'einstieg' });
    oberflaeche.meldeSchliessweg(() => { oberflaeche.schliesse(); oberflaeche.oeffne({ art: 'jahreszeit' }); });
    expect(zurueck()).toEqual(['stall', ['jahreszeit']]);
    const eintraege = browser.eintraege.length;
    oberflaeche.meldeSchliessweg(() => oberflaeche.gehe({ raum: 'kontor', fenster: { art: 'post' } }));
    expect(zurueck()).toEqual(['kontor', ['post']]);
    expect(browser.eintraege.length).toBe(eintraege + 1);
    expect(zurueck(2)).toEqual(['stall', []]);
    expect(zurueck()).toEqual(['hof', []]);
  });

  it.each([{ art: 'minispiel', startId: 'S1' }, { art: 'probe', drachenId: 'D1' }] as never[])('tut im laufenden Minispiel und in der Probe nichts, auch nicht im Hintergrund', (f) => {
    oberflaeche.betrete('stadt');
    oberflaeche.oeffne({ art: 'anschlagbrett' });
    oberflaeche.oeffne(f);
    const eintraege = browser.eintraege.length;
    for (let i = 0; i < 5; i++) expect(zurueck()[1]).toHaveLength(2);
    // ungeduldig: die nächsten Male, bevor die Historie wieder vorn ist
    for (let i = 0; i < 4; i++) browser.druecke(-1, false);
    browser.setzeUm();
    expect([lage()[0], oberflaeche.fenster.length, browser.eintraege.length]).toEqual(['stadt', 2, eintraege]);
    oberflaeche.schliesse();
    expect(zurueck()).toEqual(['stadt', []]);
  });

  it('schließt zuerst, was über dem Fenster liegt (Großansicht, Erklärzettel)', () => {
    let gross = true;
    oberflaeche.oeffne({ art: 'gruenden' });
    const ab = oberflaeche.meldeEbene(() => { gross = false; });
    expect(zurueck()).toEqual(['hof', ['gruenden']]);
    expect(gross).toBe(false);
    ab();
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('ein Sprung über mehrere Einträge schließt ein Fenster und lässt den Raum stehen', () => {
    oberflaeche.betrete('stall');
    oberflaeche.betrete('kontor');
    oberflaeche.oeffne({ art: 'post' });
    browser.druecke(-3);
    expect(lage()).toEqual(['kontor', []]);
    expect(browser.adresse).toBe('#/kontor');
    expect(zurueck()).toEqual(['stall', []]);
  });

  it('Vor bei offenem Fenster ändert nichts', () => {
    oberflaeche.oeffne({ art: 'menue' });
    oberflaeche.oeffne({ art: 'post' });
    oberflaeche.betrete('stadt');
    zurueck();
    oberflaeche.oeffne({ art: 'kalender' });
    browser.druecke(1);
    expect(lage()).toEqual(['hof', ['kalender']]);
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('eine neue Adresse wechselt den Raum hinter dem Fenster, Zurück schließt es dort', () => {
    oberflaeche.oeffne({ art: 'post' });
    browser.rufeAuf('#/stall');
    expect(lage()).toEqual(['stall', ['post']]);
    expect(zurueck()).toEqual(['stall', []]);
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('nach dem Neuladen mit offenen Fenstern bleibt kein toter Eintrag; ein Fenster aus der Adresse nutzt den vorhandenen', async () => {
    oberflaeche.betrete('stall');
    oberflaeche.oeffne({ art: 'zuchtbuch' });
    oberflaeche.oeffne({ art: 'handbuch' });
    browser.neuGeladen();
    await lade();
    expect(lage()).toEqual(['stall', []]);
    const eintraege = browser.eintraege.length;
    oberflaeche.oeffne({ art: 'zuchtbuch' });
    expect(browser.eintraege.length).toBe(eintraege);
    expect(zurueck()).toEqual(['stall', []]);
    expect(zurueck()).toEqual(['hof', []]);
  });

  it('ohne Pfad ist die Übersicht schon betreten: `betrete` legt keinen zweiten Eintrag an', async () => {
    browser.eintraege = [{ hash: '', state: null }];
    browser.neuGeladen();
    await lade();
    oberflaeche.betrete('hof');
    expect(browser.eintraege.map((e) => e.hash)).toEqual(['#/hof']);
  });

  it('Blättern verlängert den Verlauf nicht: Zurück führt aus der Box in den Raum davor', () => {
    oberflaeche.betrete('stall');
    oberflaeche.betrete('box', 'D1');
    for (const id of ['D2', 'D3']) oberflaeche.blaettereZu(id);
    expect(browser.eintraege.map((e) => e.hash)).toEqual(['#/hof', '#/stall', '#/box/D3']);
    browser.druecke(-1);
    expect(lage()).toEqual(['stall', []]);
    browser.druecke(1);
    expect([navigation.route.parameter, browser.adresse]).toEqual(['D3', '#/box/D3']);
  });

  it('Blättern im Steckbrief über der Box nimmt die Box mit, auch deren Eintrag unter dem Fenster', () => {
    oberflaeche.betrete('stall');
    oberflaeche.betrete('box', 'D1');
    oberflaeche.oeffne({ art: 'steckbrief', drachenId: 'D1' });
    oberflaeche.steckbriefReiter = 'gene';
    const eintraege = browser.eintraege.length;
    for (const id of ['D2', 'D3']) oberflaeche.blaettereZu(id);
    expect(browser.eintraege.length).toBe(eintraege);
    expect(oberflaeche.fenster).toEqual([{ art: 'steckbrief', drachenId: 'D3', reiter: 'gene' }]);
    browser.druecke(-1);
    expect([navigation.route.parameter, browser.adresse, oberflaeche.fenster.length]).toEqual(['D3', '#/box/D3', 0]);
    browser.druecke(-1);
    expect([navigation.route.pfad, browser.adresse]).toEqual(['stall', '#/stall']);
  });

  it('nach × genügt nach dem Blättern ein Zurück bis in den Raum davor; danach gilt eine neu betretene Box', () => {
    oberflaeche.betrete('stall');
    oberflaeche.betrete('box', 'D1');
    oberflaeche.oeffne({ art: 'steckbrief', drachenId: 'D1' });
    oberflaeche.blaettereZu('D2');
    oberflaeche.schliesseOberstes();
    oberflaeche.blaettereZu('D3');
    browser.druecke(-1);
    expect(lage()).toEqual(['stall', []]);
    oberflaeche.betrete('box', 'D1');
    oberflaeche.oeffne({ art: 'zuwendung', zielId: 'D1' });
    browser.druecke(-1);
    expect([navigation.route.parameter, browser.adresse]).toEqual(['D1', '#/box/D1']);
  });

  it('Blättern im Steckbrief über einem anderen Raum lässt den Raum stehen', () => {
    oberflaeche.betrete('stall');
    oberflaeche.oeffne({ art: 'steckbrief', drachenId: 'D1' });
    oberflaeche.blaettereZu('D2');
    expect(zurueck()).toEqual(['stall', []]);
    expect(zurueck()).toEqual(['hof', []]);
  });
});
