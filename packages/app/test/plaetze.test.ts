import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { neuesSpiel, serialisiere } from '@drachen/kern';
import { bestimmeStart, sucheVermisstes } from '../src/lib/offener-platz.ts';
import {
  PLAETZE_HOECHSTENS, type Umgebung, VERZEICHNIS_SCHLUESSEL, alleGestuete, benenneUm, datenVon, lagereAus, legeGestuetAn, leseVerzeichnis,
  loescheGestuet, oeffneGestuet, schalteUm, verzeichnisJetzt, vermerkeAufschrift,
} from '../src/lib/plaetze.ts';
import type { Ablage, Buendel, PlatzDaten } from '../src/lib/platz-ablage.ts';
import { ERSTER_PLATZ, PLATZ_DATEN, platzSchluessel, platzZumStand } from '../src/lib/platz-schluessel.ts';
import type { Speicher } from '../src/lib/speicher.ts';
import { StandSchreiber } from '../src/lib/stand-schreiber.ts';

const stand = (seed: number): string => serialisiere(neuesSpiel(seed));
const A = stand(1);
const B = stand(2);
const C = stand(3);
const auf = (gestuet: string) => ({ gestuet, woche: 0, gespielt: 1 });

class Abbruch extends Error {}

/** Browser im Arbeitsspeicher: `localStorage` mit gemeinsamer Obergrenze und eine Ablage; nach `stirbNach` Schreibzugriffen ist Schluss. */
class Browser {
  ls = new Map<string, string>();
  idb = new Map<string, Buendel>();
  grenze = Infinity;
  stirbNach = Infinity;
  ablageGeht = true;
  fremderTab = false;

  private schreibzugriff(): void {
    if (this.stirbNach <= 0) throw new Abbruch('Browser weg');
    this.stirbNach--;
  }

  get speicher(): Speicher {
    const { ls } = this;
    return {
      get length() { return ls.size; },
      key: (i) => [...ls.keys()][i] ?? null,
      getItem: (k) => ls.get(k) ?? null,
      setItem: (k, v) => {
        this.schreibzugriff();
        const andere = [...ls].reduce((s, [k2, v2]) => (k2 === k ? s : s + k2.length + v2.length), 0);
        if (andere + k.length + v.length > this.grenze) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
        ls.set(k, v);
      },
      removeItem: (k) => {
        this.schreibzugriff();
        ls.delete(k);
      },
    };
  }

  get ablage(): Ablage {
    const geht = (): void => {
      if (!this.ablageGeht) throw new Error('Kein IndexedDB');
    };
    return {
      liste: async () => { geht(); return [...this.idb.keys()]; },
      hole: async (id) => { geht(); return this.idb.get(id) ?? null; },
      lege: async (b, darf = () => true) => { geht(); if (!darf()) throw new Error('fremd'); this.schreibzugriff(); this.idb.set(b.id, structuredClone(b)); },
      loesche: async (id) => { geht(); this.schreibzugriff(); this.idb.delete(id); },
    };
  }

  get u(): Umgebung {
    return { speicher: this.speicher, ablage: this.ablage, darfSchreiben: () => !this.fremderTab };
  }

  speichere(id: string, text: string): Promise<string | null> {
    return new StandSchreiber(this.u, id, 20).schreibe(text);
  }

  daten(id: string): Promise<PlatzDaten | null> {
    return datenVon(this.speicher, this.ablage, id);
  }

  async staende(): Promise<string[]> {
    const { plaetze } = await alleGestuete(this.speicher, this.ablage);
    return (await Promise.all(plaetze.map(async (p) => (await this.daten(p.id))?.spielstand ?? ''))).filter(Boolean).sort();
  }

  kopie(): Browser {
    const b = new Browser();
    b.ls = new Map(this.ls);
    b.idb = new Map(this.idb);
    return b;
  }
}

/** Ein alter Einzelstand, wie ihn 1.0 hinterlässt. */
function alterEinzelstand(): Browser {
  const b = new Browser();
  b.ls.set('drachengestuet.spielstand.v1', A);
  b.ls.set('drachengestuet.einstieg-gesehen.v2', '1');
  b.ls.set('drachengestuet.letzter-bericht.v3', '{"bericht":1}');
  b.ls.set('drachengestuet.tutorial.v1', '{"aktiv":true}');
  b.ls.set('drachen:atelier-portraets-v1', '{"D1":"data:image/png;base64,AA=="}');
  return b;
}

/** Zwei Gestüte; B ist offen, A ruht. */
async function zweiGestuete(): Promise<Browser> {
  const b = alterEinzelstand();
  expect(await legeGestuetAn(b.u, 'b', { spielstand: B, tutorial: '{"b":1}' }, auf('B'))).toBeNull();
  return b;
}

beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => undefined));
afterEach(() => vi.restoreAllMocks());

describe('Übernahme des alten Einzelstands', () => {
  it('wird ohne Schreibzugriff zum ersten Platz und kann deshalb nicht abbrechen', async () => {
    const b = alterEinzelstand();
    b.stirbNach = 0;
    const s = await bestimmeStart(b.u);
    expect(s).toMatchObject({ platz: ERSTER_PLATZ, unlesbar: null, geladen: { art: 'geladen' } });
    expect(verzeichnisJetzt(b.speicher).plaetze.map((p) => p.id)).toEqual([ERSTER_PLATZ]);
  });

  it('kaputtes Verzeichnis: alle Gestüte sind wieder da, auch die ruhenden', async () => {
    const b = await zweiGestuete();
    b.ls.set(VERZEICHNIS_SCHLUESSEL, '{kaputt');
    expect(await bestimmeStart(b.u)).toMatchObject({ geladen: { art: 'leer' }, vermisst: 'irgendeiner' });
    b.ls.set(platzSchluessel('spielstand', 'b'), B);
    expect(await bestimmeStart(b.u)).toMatchObject({ platz: 'b', geladen: { art: 'geladen' } });
    expect(await b.staende()).toEqual([A, B].sort());
  });

  it('nicht lesbarer Stand bleibt unverändert liegen, das Spiel beginnt an einem neuen Platz', async () => {
    const b = alterEinzelstand();
    b.ls.set(platzSchluessel('spielstand', ERSTER_PLATZ), 'kaputt');
    const s = await bestimmeStart(b.u, () => 'neu');
    expect(s).toMatchObject({ platz: 'neu', geladen: { art: 'leer' } });
    expect(s.unlesbar).not.toBeNull();
    expect(schalteUm(b.speicher, 'neu')).toBeNull();
    expect(await b.speichere('neu', stand(4))).toBeNull();
    expect((await b.daten(ERSTER_PLATZ))?.spielstand).toBe('kaputt');
    expect(await bestimmeStart(b.u)).toMatchObject({ platz: 'neu', unlesbar: null });
  });

  it('leerer Browserspeicher bei ruhenden Gestüten: der Start sucht dort und beginnt nicht über ihnen neu', async () => {
    const b = await zweiGestuete();
    vermerkeAufschrift(b.speicher, 'b', auf('B'));
    b.idb.delete('b');
    expect(await bestimmeStart(b.u, () => 'neu')).toMatchObject({ platz: 'neu', vermisst: 'b' });
    b.ls.clear();
    expect(await bestimmeStart(b.u)).toMatchObject({ vermisst: 'irgendeiner' });
    expect(await oeffneGestuet(b.u, ERSTER_PLATZ)).toBeNull();
    expect(await bestimmeStart(b.u)).toMatchObject({ platz: ERSTER_PLATZ, geladen: { art: 'geladen' } });
  });
});

describe('Suche nach dem vermissten Gestüt', () => {
  const ruhtErster = (spielstand: string): Browser => {
    const b = new Browser();
    b.idb.set(ERSTER_PLATZ, { id: ERSTER_PLATZ, daten: { spielstand } });
    return b;
  };
  const suche = async (b: Browser, u: Umgebung = b.u) =>
    sucheVermisstes(u, await bestimmeStart(b.u, () => 'neu'), (t) => (t === 'kaputt' ? 'Unlesbar.' : null), () => 'neu', 5);
  /** Neu beginnen, speichern und ein weiteres Gestüt anlegen: Dabei wandert das neue in die Ablage. */
  const spieleWeiter = async (b: Browser): Promise<void> => {
    const { platz, vermisst } = await bestimmeStart(b.u, () => 'noch einer');
    expect({ platz, vermisst }).toEqual({ platz: 'neu', vermisst: null });
    expect(await b.speichere(platz, stand(4))).toBeNull();
    expect(vermerkeAufschrift(b.speicher, platz, auf('Neu'))).toBeNull();
    expect(await legeGestuetAn(b.u, 'c', { spielstand: C }, auf('C'))).toBeNull();
  };

  it('ganz neuer Spieler: beginnt am ersten Platz, ohne Neuladen und ohne Schreibzugriff', async () => {
    const b = new Browser();
    expect(await suche(b)).toEqual({ neuLaden: null, hinweis: null });
    expect(b.ls.size).toBe(0);
  });

  it('ein ladbares Gestüt geht auf', async () => {
    const b = ruhtErster(A);
    expect(await suche(b)).toEqual({ neuLaden: 'gestuet', hinweis: null });
    expect(await bestimmeStart(b.u)).toMatchObject({ platz: ERSTER_PLATZ, geladen: { art: 'geladen' } });
  });

  it('ein nicht ladbares bleibt in der Ablage unberührt', async () => {
    const b = ruhtErster('kaputt');
    const e = await suche(b);
    expect(e.neuLaden).toBe('neuesSpiel');
    expect(e.hinweis).toContain('Unlesbar');
    await spieleWeiter(b);
    expect(b.idb.get(ERSTER_PLATZ)?.daten.spielstand).toBe('kaputt');
  });

  it.each([
    ['antwortet zu spät', () => new Promise<string[]>((ok) => setTimeout(() => ok([ERSTER_PLATZ]), 30))],
    ['wirft', () => Promise.reject(new Error('Kein IndexedDB'))],
  ])('Ablage %s: der Stand dort überlebt, und niemand schaltet nachträglich um', async (_, liste) => {
    const b = ruhtErster(A);
    expect(await suche(b, { ...b.u, ablage: { ...b.ablage, liste } })).toMatchObject({ neuLaden: 'neuesSpiel' });
    await new Promise((ok) => setTimeout(ok, 40));
    await spieleWeiter(b);
    expect(b.idb.get(ERSTER_PLATZ)?.daten.spielstand).toBe(A);
  });

  it('nur der Stand fehlt und ist auch in der Ablage nicht: der nächste Start bleibt am neuen Platz', async () => {
    const b = alterEinzelstand();
    vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('A'));
    b.ls.delete(platzSchluessel('spielstand', ERSTER_PLATZ));
    expect(await suche(b)).toEqual({ neuLaden: null, hinweis: null });
    await spieleWeiter(b);
  });
});

describe('Anlegen und Wechseln', () => {
  it('alles, was zu einem Gestüt gehört, geht mit und kommt unverändert wieder', async () => {
    const b = alterEinzelstand();
    const vorher = await b.daten(ERSTER_PLATZ);
    expect(Object.keys(vorher ?? {}).sort()).toEqual([...PLATZ_DATEN].sort());
    await legeGestuetAn(b.u, 'b', { spielstand: B, tutorial: '{"b":1}' }, auf('B'));
    // Im Browserspeicher liegt nur noch das Beiwerk des offenen Gestüts
    expect([...b.ls.keys()].sort()).toEqual([VERZEICHNIS_SCHLUESSEL, platzSchluessel('tutorial', 'b')].sort());
    expect(await b.daten(ERSTER_PLATZ)).toEqual(vorher);
    expect(await oeffneGestuet(b.u, ERSTER_PLATZ)).toBeNull();
    expect((await bestimmeStart(b.u)).platz).toBe(ERSTER_PLATZ);
    expect(await b.daten(ERSTER_PLATZ)).toEqual(vorher);
    expect(await b.daten('b')).toEqual({ spielstand: B, tutorial: '{"b":1}' });
  });

  it('nach dem Weiterspielen gilt der neue Stand, nicht der ältere aus der Ablage', async () => {
    const b = await zweiGestuete();
    await oeffneGestuet(b.u, ERSTER_PLATZ);
    b.ls.set(platzSchluessel('spielstand', ERSTER_PLATZ), C);
    expect((await b.daten(ERSTER_PLATZ))?.spielstand).toBe(C);
    await oeffneGestuet(b.u, 'b');
    expect((await b.daten(ERSTER_PLATZ))?.spielstand).toBe(C);
  });

  it('Abbruch an jeder Stelle: Alle Gestüte bleiben lesbar und das Spiel startet mit einem davon', async () => {
    const wege: [string, Browser, (b: Browser) => Promise<string | null>, string[]][] = [
      ['anlegen', alterEinzelstand(), (b) => legeGestuetAn(b.u, 'b', { spielstand: B, einstieg: '1' }, auf('B')), [A]],
      ['wechseln', await zweiGestuete(), (b) => oeffneGestuet(b.u, ERSTER_PLATZ), [A, B]],
    ];
    for (const [name, anfang, weg, vorher] of wege) {
      let schritte = 0;
      for (; schritte < 100; schritte++) {
        const b = anfang.kopie();
        b.stirbNach = schritte;
        await weg(b).catch((e: unknown) => {
          if (!(e instanceof Abbruch)) throw e;
        });
        const fertig = b.stirbNach > 0;
        b.stirbNach = Infinity;
        const da = await b.staende();
        for (const s of vorher) expect(da, `${name}, Abbruch nach ${schritte}`).toContain(s);
        const start = await bestimmeStart(b.u);
        expect(start.geladen.art, `${name}, Abbruch nach ${schritte}`).toBe('geladen');
        // Was das alte Gestüt sonst noch hatte, ist auch noch da
        expect(await b.daten(ERSTER_PLATZ), `${name}, Abbruch nach ${schritte}`).toEqual(await anfang.daten(ERSTER_PLATZ));
        // Der nächste Wechsel räumt auf, ohne etwas zu verlieren
        await lagereAus(b.u);
        expect(await b.staende()).toEqual(da);
        if (fertig) break;
      }
      expect(schritte, name).toBeGreaterThan(3);
      expect(schritte, name).toBeLessThan(100);
    }
  });

  it.each([['mit Ablage', true, [0, 10]], ['ohne Ablage', false, [0, 10, A.length - 1]]] as const)('voller Speicher %s: Meldung, nichts verändert', async (_, ablageGeht, frei) => {
    const b = alterEinzelstand();
    b.ablageGeht = ablageGeht;
    expect(await legeGestuetAn(b.u, 'b', { spielstand: B, tutorial: '{"b":1}' }, auf('B'))).toBeNull();
    const belegt = [...b.ls].reduce((s, [k, v]) => s + k.length + v.length, 0);
    for (const n of frei) {
      b.grenze = belegt + n;
      const vorher = new Map(b.ls);
      const beiwerk = { einstieg: '1', tutorial: 'x'.repeat(200) };
      expect(await legeGestuetAn(b.u, 'c', { spielstand: C, ...beiwerk }, auf('C')), `frei: ${n}`).toMatch(/voll/);
      if (ablageGeht) expect(await oeffneGestuet(b.u, ERSTER_PLATZ), `frei: ${n}`).toMatch(/voll/);
      expect(b.ls).toEqual(vorher);
      expect(await b.staende()).toEqual([A, B].sort());
    }
  });

  it('voller Speicher beim Speichern ohne Ablage: der alte Stand bleibt', async () => {
    const b = alterEinzelstand();
    b.grenze = 100;
    b.ablageGeht = false;
    expect(await b.speichere(ERSTER_PLATZ, stand(2))).toMatch(/voll/);
    expect(b.ls.get(platzSchluessel('spielstand', ERSTER_PLATZ))).toBe(A);
  });

  it('ohne IndexedDB bleiben alle Gestüte im Browserspeicher', async () => {
    const b = alterEinzelstand();
    b.ablageGeht = false;
    expect(await legeGestuetAn(b.u, 'b', { spielstand: B }, auf('B'))).toBeNull();
    expect(await oeffneGestuet(b.u, ERSTER_PLATZ)).toBeNull();
    expect(await b.staende()).toEqual([A, B].sort());
    expect(await loescheGestuet(b.u, 'b')).toBeNull();
    expect(await b.staende()).toEqual([A]);
    // Kommt die Ablage wieder, zieht das nächste Speichern den Stand um
    b.ablageGeht = true;
    expect(await b.speichere(ERSTER_PLATZ, C)).toBeNull();
    expect(b.ls.has(platzSchluessel('spielstand', ERSTER_PLATZ))).toBe(false);
    expect((await b.daten(ERSTER_PLATZ))?.spielstand).toBe(C);
  });

  it('ein Stand, der sich nicht laden lässt, wird nicht geöffnet', async () => {
    const b = await zweiGestuete();
    const vorher = new Map(b.ls);
    expect(await oeffneGestuet(b.u, ERSTER_PLATZ, () => 'geht nicht')).toBe('geht nicht');
    expect(await oeffneGestuet(b.u, 'gibt-es-nicht')).toMatch(/keinen Spielstand/);
    expect(b.ls).toEqual(vorher);
  });

  it('hat ein anderer Tab übernommen, ändert dieser nichts mehr', async () => {
    const b = await zweiGestuete();
    b.fremderTab = true;
    const vorher = new Map(b.ls);
    expect(await oeffneGestuet(b.u, ERSTER_PLATZ)).toMatch(/anderen Tab/);
    expect(await loescheGestuet(b.u, ERSTER_PLATZ)).toMatch(/anderen Tab/);
    expect(b.ls).toEqual(vorher);
    expect(await b.staende()).toEqual([A, B].sort());
  });

  it(`höchstens ${PLAETZE_HOECHSTENS} Gestüte`, async () => {
    const b = alterEinzelstand();
    for (let i = 1; i < PLAETZE_HOECHSTENS; i++) expect(await legeGestuetAn(b.u, `p${i}`, { spielstand: B }, auf('B'))).toBeNull();
    expect(await legeGestuetAn(b.u, 'zuviel', { spielstand: C }, auf('C'))).toMatch(/Lösche zuerst/);
    expect(await b.staende()).toHaveLength(PLAETZE_HOECHSTENS);
  });
});

describe('Umbenennen und Löschen', () => {
  it('eigener Name bleibt beim Speichern; leer nimmt ihn zurück', async () => {
    const b = await zweiGestuete();
    const name = (id: string) => leseVerzeichnis(b.speicher)?.plaetze.find((p) => p.id === id)?.name;
    expect(benenneUm(b.speicher, ERSTER_PLATZ, '  Mein erstes  ')).toBeNull();
    vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('A'));
    expect(name(ERSTER_PLATZ)).toBe('Mein erstes');
    expect(leseVerzeichnis(b.speicher)?.aktiv).toBe('b');
    benenneUm(b.speicher, ERSTER_PLATZ, '  ');
    expect(name(ERSTER_PLATZ)).toBeNull();
    expect((await b.daten(ERSTER_PLATZ))?.spielstand).toBe(A);
  });

  it('löscht nur das gewählte, nie das offene', async () => {
    const b = await zweiGestuete();
    expect(await loescheGestuet(b.u, 'b')).toMatch(/offene/);
    expect(await loescheGestuet(b.u, ERSTER_PLATZ)).toBeNull();
    expect(await b.staende()).toEqual([B]);
    expect(leseVerzeichnis(b.speicher)?.plaetze.map((p) => p.id)).toEqual(['b']);
  });

  it('Abbruch beim Löschen trifft kein anderes Gestüt', async () => {
    const anfang = await zweiGestuete();
    for (let n = 0; n < 12; n++) {
      const b = anfang.kopie();
      b.stirbNach = n;
      await loescheGestuet(b.u, ERSTER_PLATZ).catch(() => undefined);
      b.stirbNach = Infinity;
      expect((await b.daten('b'))?.spielstand).toBe(B);
      expect(await bestimmeStart(b.u)).toMatchObject({ platz: 'b', geladen: { art: 'geladen' } });
    }
  });
});

it('Schlüssel und Platz passen zusammen; der erste Platz behält die alten', () => {
  for (const id of [ERSTER_PLATZ, 'x-1']) expect(platzZumStand(platzSchluessel('spielstand', id))).toBe(id);
  expect(platzZumStand('drachengestuet.spielstand.beschaedigt')).toBeNull();
  expect(new Set(PLATZ_DATEN.flatMap((w) => [platzSchluessel(w, ERSTER_PLATZ), platzSchluessel(w, 'x')])).size).toBe(PLATZ_DATEN.length * 2);
});

it('Löschen räumt den Browserspeicher nicht, wenn inzwischen ein anderer Tab dieses Gestüt geöffnet hat', async () => {
  const b = await zweiGestuete();
  const loesche = async (id: string): Promise<void> => {
    await oeffneGestuet(b.u, ERSTER_PLATZ);
    b.idb.delete(id);
    b.fremderTab = true;
  };
  expect(await loescheGestuet({ ...b.u, ablage: { ...b.ablage, loesche } }, ERSTER_PLATZ)).not.toBeNull();
  expect(b.ls.get(platzSchluessel('einstieg', ERSTER_PLATZ))).toBe('1');
});

describe('Speichern des offenen Gestüts (ADR 0070)', () => {
  const SCHLUESSEL = platzSchluessel('spielstand', ERSTER_PLATZ);
  const geladen = async (b: Browser): Promise<string | null> => {
    const s = await bestimmeStart(b.u);
    return s.geladen.art === 'geladen' ? serialisiere(s.geladen.stand) : null;
  };
  /** Ablage, deren Schreiben erst auf Zuruf fertig wird. */
  const langsam = (b: Browser): { u: Umgebung; weiter: () => void } => {
    const wartend: (() => void)[] = [];
    const lege: Ablage['lege'] = async (x, darf) => {
      await new Promise<void>((ok) => wartend.push(ok));
      await b.ablage.lege(x, darf);
    };
    return { u: { ...b.u, ablage: { ...b.ablage, lege } }, weiter: () => wartend.shift()?.() };
  };
  const ruhe = () => new Promise((ok) => setTimeout(ok, 0));

  it('ein alter Stand zieht beim ersten Speichern um, samt Beiwerk', async () => {
    const b = alterEinzelstand();
    expect(await b.speichere(ERSTER_PLATZ, B)).toBeNull();
    vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('B'));
    expect(b.ls.has(SCHLUESSEL)).toBe(false);
    expect(b.idb.get(ERSTER_PLATZ)?.daten).toMatchObject({ spielstand: B, bericht: '{"bericht":1}' });
    expect(await geladen(b)).toBe(B);
  });

  it('Abbruch an jeder Stelle: Beim nächsten Start gilt der alte oder der neue Stand, nie keiner', async () => {
    for (let n = 0; n < 6; n++) {
      const b = alterEinzelstand();
      vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('A'));
      b.stirbNach = n;
      await b.speichere(ERSTER_PLATZ, B).catch(() => undefined);
      b.stirbNach = Infinity;
      expect([A, B], `Abbruch nach ${n}`).toContain(await geladen(b));
    }
  });

  it('die Seite schließt, während noch geschrieben wird: Der Nachtrag gilt, auch wenn das Schreiben danach ankommt', async () => {
    const b = alterEinzelstand();
    const { u, weiter } = langsam(b);
    const s = new StandSchreiber(u, ERSTER_PLATZ);
    const lauf = s.schreibe(B);
    expect(s.schreibt).toBe(true);
    expect(s.schreibeSofort(C)).toBeNull();
    await ruhe();
    weiter();
    expect(await lauf).toBeNull();
    expect(s.schreibt).toBe(false);
    expect(b.idb.get(ERSTER_PLATZ)?.daten.spielstand).toBe(B);
    expect(await geladen(b)).toBe(C);
    // Lebt die Seite weiter, räumt das nächste Speichern den Nachtrag weg
    const danach = s.schreibe(A);
    await ruhe();
    weiter();
    expect(await danach).toBeNull();
    expect(b.ls.has(SCHLUESSEL)).toBe(false);
    vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('A'));
    expect(await geladen(b)).toBe(A);
  });

  it('antwortet die Ablage nicht, geht alles in den Browserspeicher; eine späte Antwort überholt nichts', async () => {
    const b = alterEinzelstand();
    const { u, weiter } = langsam(b);
    const s = new StandSchreiber(u, ERSTER_PLATZ, 5);
    expect(await s.schreibe(B)).toBeNull();
    expect(b.ls.get(SCHLUESSEL)).toBe(B);
    expect(await s.schreibe(C)).toBeNull();
    weiter();
    await ruhe();
    expect(b.idb.get(ERSTER_PLATZ)?.daten.spielstand).toBe(B);
    expect(await geladen(b)).toBe(C);
  });

  it('hat ein anderer Tab übernommen, ändert ein spätes Schreiben nichts an dessen Stand', async () => {
    const b = alterEinzelstand();
    const { u, weiter } = langsam(b);
    const lauf = new StandSchreiber(u, ERSTER_PLATZ).schreibe(B);
    await ruhe();
    b.fremderTab = true;
    b.ls.set(SCHLUESSEL, C);
    weiter();
    expect(await lauf).toBeNull();
    expect(b.idb.size).toBe(0);
    expect(b.ls.get(SCHLUESSEL)).toBe(C);
  });

  it('gibt die Ablage ein vorhandenes Gestüt nicht heraus, beginnt kein neues Spiel', async () => {
    const b = alterEinzelstand();
    await b.speichere(ERSTER_PLATZ, B);
    vermerkeAufschrift(b.speicher, ERSTER_PLATZ, auf('B'));
    b.ablageGeht = false;
    await expect(bestimmeStart(b.u)).rejects.toThrow('Kein IndexedDB');
    const stumm = { ...b.u, ablage: { ...b.ablage, hole: () => new Promise<never>(() => undefined) } };
    await expect(bestimmeStart(stumm, undefined, 5)).rejects.toThrow(/antwortet nicht/);
    b.ablageGeht = true;
    expect(await geladen(b)).toBe(B);
  });

  it('ein Porträt, das nach dem letzten Speichern dazukam, geht beim Wechsel mit', async () => {
    const b = await zweiGestuete();
    await oeffneGestuet(b.u, ERSTER_PLATZ);
    b.ls.set(platzSchluessel('portraets', ERSTER_PLATZ), '{"neu":1}');
    await oeffneGestuet(b.u, 'b');
    expect((await b.daten(ERSTER_PLATZ))?.portraets).toBe('{"neu":1}');
  });
});
