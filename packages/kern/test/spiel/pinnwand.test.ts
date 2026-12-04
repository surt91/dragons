/**
 * Pinnwand im Kontor (ADR 0030): eine reine Abfrage. Sie ist geordnet und gruppiert, der Raum zeigt die dringendsten
 * Einträge, „neu“ verschwindet mit dem Ansehen und kommt mit einer Änderung wieder; Zeitungsausschnitte nennen nur
 * Rivalen, denen das Gestüt begegnet ist, und hängen nur eine Weile. Die Abfrage ändert nichts am Spiel.
 */
import { describe, expect, it } from 'vitest';
import {
  AUSSCHNITT_TEXTE, PINNWAND, PINNWAND_ART, PINNWAND_ARTEN, PINNWAND_GRUPPEN, type Pinnwand, type Spielstand, deserialisiere,
  RIVALEN_MIT_GESICHT, eigeneDrachen, festtagInWoche, mitBlessur, naechsterFesttag, pinnwand, rivaleBegegnet, rivalenAkten, sehePinnwandAn, serialisiere, zeitungsausschnitte,
} from '../../src/index.ts';
import { fuelleText } from '../../src/spiel/grundlagen.ts';
import { spiele } from '../../werkzeuge/spieler.ts';

const SEEDS = [1, 2, 3];
const JAHRE = 3;

/** Stände an jedem dritten Halt einiger Partien (der simulierte Spieler nutzt Expeditionen, Lehraufträge, Festtage). */
const STAENDE: Spielstand[] = SEEDS.flatMap((seed) => {
  const liste: Spielstand[] = [];
  let n = 0;
  spiele(seed, { haltung: 'bindung', p: 0.55 }, {
    jahre: JAHRE, schritt: ({ amHalt }) => {
      if (n++ % 3 === 0) liste.push(amHalt);
      return false;
    },
  });
  return liste;
});

function pruefeOrdnung(p: Pinnwand): void {
  for (let i = 1; i < p.eintraege.length; i++) expect(p.eintraege[i - 1]!.dringlichkeit).toBeGreaterThanOrEqual(p.eintraege[i]!.dringlichkeit);
  expect(p.imRaum).toEqual(p.eintraege.slice(0, PINNWAND.imRaum));
  expect(new Set(p.eintraege.map((e) => e.schluessel)).size).toBe(p.eintraege.length);
  const reihenfolge = p.gruppen.map((g) => PINNWAND_GRUPPEN.indexOf(g.gruppe));
  expect(reihenfolge).toEqual([...reihenfolge].sort((a, b) => a - b));
  for (const g of p.gruppen) {
    expect(g.eintraege.length).toBeGreaterThan(0);
    for (const e of g.eintraege) expect(e.gruppe).toBe(g.gruppe);
  }
  expect(p.gruppen.reduce((n, g) => n + g.eintraege.length, 0)).toBe(p.eintraege.length);
  for (const e of p.eintraege) {
    expect(e.gruppe).toBe(PINNWAND_ART[e.art].gruppe);
    expect(e.form).toBe(PINNWAND_ART[e.art].form);
    expect(e.titel.length).toBeGreaterThan(0);
    for (const z of [e.titel, ...e.zeilen]) expect(z, z).not.toMatch(/[{}]|undefined|null/);
  }
}

describe('Pinnwand', () => {
  it('Tabellen sind vollständig; jede Art hat eine Gruppe und eine Form', () => {
    for (const a of PINNWAND_ARTEN) expect(PINNWAND_GRUPPEN).toContain(PINNWAND_ART[a].gruppe);
    expect(PINNWAND.imRaum).toBeGreaterThanOrEqual(6);
    expect(PINNWAND.imRaum).toBeLessThanOrEqual(8);
  });

  it('geordnet nach Dringlichkeit, gruppiert ohne leere Gruppen; der nächste Festtag hängt immer', () => {
    expect(STAENDE.length).toBeGreaterThan(20);
    for (const s of STAENDE) {
      const p = pinnwand(s);
      pruefeOrdnung(p);
      const f = naechsterFesttag(s.woche);
      expect(p.eintraege.filter((e) => e.art === 'festtag').map((e) => e.schluessel)).toEqual([`festtag:${f.id}`]);
      // Aufträge gibt es noch nicht: die Gruppe erscheint nie
      expect(p.gruppen.some((g) => g.gruppe === 'auftraege')).toBe(false);
    }
  });

  it('über die Partien kommen Hinweise, Unterwegs, Laufendes und Zeitungsausschnitte vor', () => {
    const arten = new Set(STAENDE.flatMap((s) => pinnwand(s).eintraege.map((e) => e.art)));
    for (const a of ['festtag', 'ausschnitt', 'schlupf'] as const) expect(arten, a).toContain(a);
    expect(arten.has('unterwegs') || arten.has('expedition') || arten.has('schatzsuche') || arten.has('geruecht')).toBe(true);
  });

  it('ein geschonter Drache hängt bis zum Ende der Schonung an der Pinnwand und führt zum Steckbrief', () => {
    const s = STAENDE.find((x) => eigeneDrachen(x).length > 0 && eigeneDrachen(x).every((d) => !d.blessur || x.woche >= d.blessur.bis))!;
    const d = eigeneDrachen(s)[0]!;
    const geschont: Spielstand = { ...s, drachen: { ...s.drachen, [d.id]: mitBlessur(d, s.woche, s.woche + 3, 'im Turnier') } };
    const eintrag = pinnwand(geschont).eintraege.find((e) => e.art === 'schonung');
    expect(eintrag?.ziel).toEqual({ art: 'steckbrief', drachenId: d.id });
    expect(eintrag?.titel).toContain(d.rufname);
    pruefeOrdnung(pinnwand(geschont));
    expect(pinnwand({ ...geschont, woche: s.woche + 3 }).eintraege.some((e) => e.art === 'schonung')).toBe(false);
    expect(pinnwand(s).eintraege.some((e) => e.art === 'schonung')).toBe(false);
  });

  it('„neu“ verschwindet mit dem Ansehen; ein zweites Ansehen ändert nichts; die Merkliste bleibt so lang wie die Pinnwand', () => {
    for (const s of STAENDE.slice(0, 15)) {
      const gesehen = sehePinnwandAn(s);
      const p = pinnwand(gesehen);
      expect(p.neu).toBe(0);
      expect(p.eintraege.every((e) => !e.neu)).toBe(true);
      expect(sehePinnwandAn(gesehen)).toBe(gesehen);
      expect(Object.keys(gesehen.pinnwand!.gesehen)).toHaveLength(p.eintraege.length);
    }
  });

  it('ein neuer Eintrag ist nach dem Ansehen wieder neu (der nächste Festtag)', () => {
    const s = STAENDE.find((x) => festtagInWoche(x.woche) === null)!;
    const gesehen = sehePinnwandAn(s);
    const weiter = { ...gesehen, woche: naechsterFesttag(gesehen.woche).woche + 1 };
    const fest = pinnwand(weiter).eintraege.find((e) => e.art === 'festtag')!;
    expect(fest.neu).toBe(true);
  });

  it('die Abfrage ändert nichts am Spielstand und ist nach Speichern und Laden dieselbe', () => {
    for (const s of STAENDE.slice(0, 8)) {
      const vorher = serialisiere(s);
      const p = pinnwand(s);
      expect(serialisiere(s)).toBe(vorher);
      expect(JSON.stringify(pinnwand(deserialisiere(vorher)))).toBe(JSON.stringify(p));
    }
  });

  it('Zeitungsausschnitte: nur über begegnete Rivalen, nur eine Weile, neueste zuerst, ohne offene Platzhalter', () => {
    let gesehen = 0;
    for (const s of STAENDE) {
      const z = zeitungsausschnitte(s);
      for (let i = 1; i < z.length; i++) expect(z[i - 1]!.erschienen).toBeGreaterThanOrEqual(z[i]!.erschienen);
      for (const a of z) {
        gesehen++;
        expect(rivaleBegegnet(s, a.rivale)).toBe(true);
        expect(s.woche - a.erschienen).toBeGreaterThanOrEqual(0);
        expect(s.woche - a.erschienen).toBeLessThan(PINNWAND.ausschnittWochen);
        expect(`${a.schlagzeile} ${a.unterzeile}`).not.toMatch(/[{}]/);
      }
    }
    expect(gesehen).toBeGreaterThan(0);
  });

  it('Schlagzeilen sind kurz', () => {
    const werte = { schild: 'Klingenschwinge die Zweite', gestuet: 'Gestüt Silberquell', imWettbewerb: 'im Königlichen Zielschießen', beimFest: 'bei der Meisterschaft', vorgaenger: 'Pfeilwind' };
    for (const t of Object.values(AUSSCHNITT_TEXTE)) {
      expect(fuelleText(t.schlagzeile, null, werte).length).toBeLessThanOrEqual(60);
      expect(fuelleText(t.unterzeile, null, werte).split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });
});

describe('Aktenschrank', () => {
  it('Akten nur von begegneten Rivalen; die übrigen zählen als „noch keine Akte“', () => {
    for (const s of STAENDE) {
      const a = rivalenAkten(s);
      expect(a.bekannt.length + a.unbekannt).toBe(RIVALEN_MIT_GESICHT.length);
      for (const k of a.bekannt) expect(rivaleBegegnet(s, k.id)).toBe(true);
    }
    // ein neues Spiel kennt noch niemanden
    expect(rivalenAkten(STAENDE[0]!).bekannt).toHaveLength(0);
    expect(STAENDE.some((s) => rivalenAkten(s).bekannt.length > 0)).toBe(true);
  });
});
