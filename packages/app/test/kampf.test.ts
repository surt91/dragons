/** Kampf in der App: Ablauf der Phasen und Texte – die App rechnet nichts nach, sie zeigt, was der Kern liefert. */
import { describe, expect, it } from 'vitest';
import {
  KAMPF, KOMMANDO, KOMMANDOS, type Kampfaufgabe, NPC_ARTWERTE, SPIEL_ARTEN, gebaeudeStufe, kampfVerlauf, probeKampfaufgabe,
  FEINE_ZEICHEN, ZEICHEN, ehrentitel, schonungsGrund, standardArtVon, startvorbereitung, veranstaltung,
} from '@drachen/kern';
import {
  KAMPF_TEMPO, beginne, berichtGang, gangNummer, kannSchauen, sichtbareAnsage, sichtbareSeiten, schaue, testZuege, ueberspringe, waehle, weiter, zurueckZumErsten,
} from '../src/minispiele/kampf/ablauf.ts';
import { BAND_ORTE, KAMPF_FEINE_ZEICHEN, KAMPF_KOMMANDOS, KAMPF_ZEICHEN } from '@drachen/darstellung';
import { DEMOS } from '../src/lib/demo.ts';
import { szeneFuer } from '../src/raeume/index.ts';
import type { Objekt } from '../src/raeume/typen.ts';
import { BAND_REIHENFOLGE, ansageText, ausgangText, endTafel, fallendesBand, finteText, gangTafel, haengendeBaender, siegerDesKampfs, tafelZeile, werteText } from '../src/minispiele/kampf/texte.ts';
import { uebungszielAusText, uebungszielName, uebungszielText } from '../src/lib/trainingsplatz.ts';

function aufgabe(seed: number, auge = false, finte?: number): Kampfaufgabe {
  return probeKampfaufgabe({
    seed, eigen: NPC_ARTWERTE.glutdrache, gegnerart: SPIEL_ARTEN[seed % 3]!, finte,
    handhabung: { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: auge ? 1 : 0 },
  });
}

describe('Ablauf des Kampfs', () => {
  it('Ansage → Wahl wartet ohne Ende; erst ein Kommando führt weiter, bis zum Ende mit dem Stand des Kerns', () => {
    const a = aufgabe(4);
    let ab = beginne(a, 0);
    expect(ab.phase).toBe('ansage');
    ab = weiter(ab, KAMPF_TEMPO.ansage + 0.01);
    expect(ab.phase).toBe('wahl');
    // keine Zeitgrenze: auch nach einer Stunde wird nicht gewählt
    expect(weiter(ab, 3600).phase).toBe('wahl');
    let t = 10;
    for (let i = 0; i < KAMPF.gaenge && ab.phase !== 'ende'; i++) {
      expect(gangNummer(ab)).toBe(i + 1);
      const vorher = sichtbareSeiten(ab);
      ab = waehle(a, ab, KOMMANDOS[i % 4]!, t);
      expect(ab.phase).toBe('ausfuehrung');
      // während der Ausführung sieht man noch den Stand vor dem Gang
      expect(sichtbareSeiten(ab)).toEqual(vorher);
      ab = ueberspringe(ab, (t += 1));
      expect(['wahl', 'ende']).toContain(ab.phase);
      expect(berichtGang(ab)?.nr).toBe(i);
    }
    expect(ab.phase).toBe('ende');
    expect(ab.zustand).toEqual(kampfVerlauf(a, ab.zuege));
    expect(ab.zustand.ergebnis).not.toBeNull();
  });

  it('wer früh sieht, darf schon während der Ansage wählen; nach dem Ende nimmt der Ablauf nichts mehr an', () => {
    const a = aufgabe(2);
    const ab = beginne(a, 0);
    expect(waehle(a, ab, 'abwehr', 0.2).phase).toBe('ausfuehrung');
    let x = ab;
    while (x.phase !== 'ende') x = ueberspringe(waehle(a, ueberspringe(x, 0), 'vorstoss', 0), 0);
    expect(waehle(a, x, 'odem', 1)).toBe(x);
  });

  it('das Ruhige Auge zeigt einmal die sichere Ansage und gilt für den Zug dieses Gangs', () => {
    const a = aufgabe(9, true, 0.45);
    let ab = weiter(beginne(a, 0), 5);
    expect(kannSchauen(ab)).toBe(true);
    ab = schaue(a, ab, 5);
    expect(ab.phase).toBe('ansage');
    expect(sichtbareAnsage(ab)?.sicher).toBe(true);
    expect(kannSchauen(ab)).toBe(false);
    ab = waehle(a, ab, 'abwehr', 6);
    expect(ab.zuege[0]).toEqual({ kommando: 'abwehr', auge: true });
    ab = ueberspringe(ab, 7);
    expect(kannSchauen(ab)).toBe(false);
    // ohne die Technik gibt es kein Auge
    expect(kannSchauen(weiter(beginne(aufgabe(9), 0), 5))).toBe(false);
  });

  it('der Testmodus spielt mit dem Piloten des Kerns einen gültigen Kampf zu Ende', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const a = aufgabe(seed, true);
      for (const staerke of ['gut', 'mittel', 'schwach'] as const) {
        const z = testZuege(a, staerke, seed);
        expect(kampfVerlauf(a, z).vorbei).toBe(true);
        expect(z.filter((x) => x.auge).length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('im Zweispieler-Kampf wählen beide Drachen verdeckt nacheinander; Rückgang vor der zweiten Wahl bleibt möglich', () => {
    const a: Kampfaufgabe = { ...aufgabe(5, true), zweispieler: true };
    let ab = beginne(a, 0);
    expect(ab.phase).toBe('wahl');
    expect(ab.amZug).toBe('eigen');
    expect(kannSchauen(ab)).toBe(false);
    expect(sichtbareAnsage(ab)).toBeNull();

    // Erster Drache wählt verdeckt → zweiter ist am Zug, kein Gang ist aufgelöst.
    ab = waehle(a, ab, 'vorstoss', 1);
    expect(ab.phase).toBe('wahl');
    expect(ab.amZug).toBe('gegner');
    expect(ab.zuege).toHaveLength(0);

    // Vor der zweiten Wahl kann die erste noch geändert werden.
    ab = zurueckZumErsten(ab, 2);
    expect(ab.amZug).toBe('eigen');
    ab = waehle(a, ab, 'abwehr', 3);
    expect(ab.amZug).toBe('gegner');

    // Zweiter Drache bestätigt → Ausführung beginnt mit beiden Kommandos.
    ab = waehle(a, ab, 'vorstoss', 4);
    expect(ab.phase).toBe('ausfuehrung');
    expect(ab.zuege).toEqual([{ kommando: 'abwehr', gegnerKommando: 'vorstoss' }]);
    ab = ueberspringe(ab, 5);
    expect(['wahl', 'ende']).toContain(ab.phase);
    if (ab.phase === 'wahl') expect(ab.amZug).toBe('eigen');

    const autoZuege = testZuege(a, 'mittel', 5);
    expect(kampfVerlauf(a, autoZuege).vorbei).toBe(true);
    expect(autoZuege.every((z) => z.gegnerKommando !== undefined && !z.auge)).toBe(true);
  });
});

describe('Texte des Kampfs', () => {
  it('die Ansage beschreibt, was man sieht, und nennt nie das Kommando', () => {
    const t = ansageText('Brocken', { grob: 'ducken', fein: 'nuestern', sicher: false });
    expect(t).toBe('Brocken duckt sich. Die Nüstern glühen.');
    for (const k of KOMMANDOS) expect(t).not.toContain(KOMMANDO[k].name);
  });

  it('Bänder fallen in fester Reihenfolge, das Halsband zuletzt', () => {
    expect(BAND_REIHENFOLGE.at(-1)).toBe('hals');
    expect(haengendeBaender(3)).toEqual(BAND_REIHENFOLGE);
    expect(haengendeBaender(1)).toEqual(['hals']);
    expect(fallendesBand(3)).toBe('schweif');
    expect(fallendesBand(1)).toBe('hals');
  });

  it('jeder Gang hat einen Satz, die Werte in Worten und – bei einer Finte – ihre Aufdeckung', () => {
    let finten = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const a = aufgabe(seed, false, 0.45);
      const zuege = KOMMANDOS.concat(KOMMANDOS).slice(0, KAMPF.gaenge).map((kommando) => ({ kommando }));
      let z = kampfVerlauf(a, []);
      for (const zug of zuege) {
        if (z.vorbei) break;
        const vorher = { eigen: z.eigen.baender, gegner: z.gegner.baender };
        z = kampfVerlauf(a, [...z.gaenge.map((g) => ({ kommando: g.kommando })), zug]);
        const g = z.gaenge.at(-1)!;
        expect(ausgangText(g, 'Brocken', vorher).length).toBeGreaterThan(10);
        expect(g.satz.length).toBeGreaterThan(10);
        if (g.ausgang !== 'abgewartet') expect(werteText(g, 'Brocken')).toMatch(/Wert \d+ gegen \d+/);
        const f = finteText(g, 'Brocken');
        if (g.finte) {
          finten++;
          expect(f).toMatch(/^Es war eine Finte/);
        }
      }
    }
    expect(finten).toBeGreaterThan(5);
  });

  it('die Tafel des Spickzettels: jedes Kommando schlägt genau eines und unterliegt genau einem', () => {
    for (const k of KOMMANDOS) {
      expect(tafelZeile(k).schlaegt).toHaveLength(1);
      expect(tafelZeile(k).unterliegt).toHaveLength(1);
    }
  });

  it('K.-o.-Kampf (Vorführstand „turnier“): LP-Verlauf, bänderfreie Texte, Übungskampf-Kurztext und Vorrunde', { timeout: 60_000 }, () => {
    const koAufgabe: Kampfaufgabe = { ...aufgabe(5), art: 'ko' };
    expect(kampfVerlauf(koAufgabe, []).gaenge).toEqual([]);
    const zuege = testZuege(koAufgabe, 'gut', 5);
    const fertig = kampfVerlauf(koAufgabe, zuege);
    expect(fertig.vorbei).toBe(true);
    expect(siegerDesKampfs(koAufgabe, fertig)).toBe(fertig.ergebnis!.sieger);
    for (const g of fertig.gaenge) {
      const t = ausgangText(g, 'Brocken', { eigen: 3, gegner: 3 }, undefined, 'ko');
      expect(t).not.toMatch(/Band/i);
      if (g.ausgang === 'gewonnen' || g.ausgang === 'verloren') expect(t).toMatch(/\d+ LP/);
      expect(g.satz).not.toMatch(/Band/i);
    }
    const koZiel = uebungszielAusText('kampf-ko~D2~selbst')!;
    expect(koZiel).toEqual({ disziplin: 'kampf', art: 'ko', gegnerId: 'D2', fuehrung: 'selbst' });
    expect(uebungszielName(koZiel)).toBe('K.-o.-Kampf');
    expect(uebungszielText(koZiel)).toBe('kampf-ko~D2~selbst');

    const t = DEMOS.turnier().stand;
    const offen = t.wettbewerb.offeneStarts.find((x) => x.turnier)!;
    const vb = startvorbereitung(t, offen.id);
    expect(vb.aufgabe.disziplin === 'kampf' && vb.start.turnier?.runde === 'viertelfinale').toBe(true);
    expect(vb.aufgabe.disziplin === 'kampf' && vb.aufgabe.aufgabe.art === 'ko').toBe(true);
  });
});

describe('Vorführstand kampf', () => {
  it('Glutdrache mit Ruhigem Auge und Rammstoß, Kampfring 2, ein Kampf am letzten Festtag, heute selbst genannt, einer geschont', { timeout: 60_000 }, () => {
    const s = DEMOS.kampf().stand;
    expect(gebaeudeStufe(s, 'kampfring')).toBe(2);
    expect(s.personal.some((p) => p.id === 'arenameister-bruno')).toBe(true);
    const glut = Object.values(s.drachen).find((d) => d.status === 'stall' && standardArtVon(d.artanteile) === 'glutdrache')!;
    expect(glut).toBeDefined();
    expect(glut.techniken?.['ruhigesAuge'] ?? 0).toBeGreaterThanOrEqual(3);
    expect(glut.techniken?.['rammstoss'] ?? 0).toBeGreaterThanOrEqual(3);
    const kampf = s.wettbewerb.ergebnisse.filter((e) => e.zweikampf && e.drachenId === glut.id);
    expect(kampf.length).toBeGreaterThan(0);
    const offen = s.wettbewerb.offeneStarts.find((x) => x.drachenId === glut.id && x.fuehrung === 'selbst')!;
    expect(veranstaltung(offen.veranstaltungId).disziplin).toBe('kampf');
    const v = startvorbereitung(s, offen.id);
    expect(v.aufgabe.disziplin === 'kampf' && v.aufgabe.aufgabe.eigen.auge).toBe(1);
    expect(Object.values(s.drachen).some((d) => schonungsGrund(s, d.id) !== null)).toBe(true);
  });

  it('ein geschonter Drache trägt keinen Verband mehr (Spieltest 10, Nr. 8): „geschont“ steht auf dem Hängeschild unter dem Namensschild und in der Statuszeile der Box', { timeout: 60_000 }, () => {
    const s = DEMOS.kampf().stand;
    const geschont = Object.values(s.drachen).find((d) => schonungsGrund(s, d.id) !== null)!;
    const verbaende = (o: readonly Objekt[]) => o.filter((x) => x.id.startsWith('verband') || (x.art === 'bild' && x.bild === 'stall/verband'));
    const stall = szeneFuer('stall', s);
    expect(verbaende(stall.objekte)).toHaveLength(0);
    const box = szeneFuer('box', s, geschont.id);
    expect(verbaende(box.objekte)).toHaveLength(0);
    // Rangfolge (Auftraggeber 2026-12-26): Rauchfang trägt auch einen Ehrentitel, „geschont“ geht vor
    const haengeschild = stall.schilder.filter((x) => x.art === 'haengeschild' && x.hotspot?.text.startsWith(geschont.rufname));
    expect(haengeschild).toHaveLength(1);
    expect(haengeschild[0]).toMatchObject({ zeichen: 'verband', text: expect.stringMatching(/^geschont/) });
    expect(haengeschild[0]!.hotspot!.text).toContain(schonungsGrund(s, geschont.id)!);
    const { blessur: _blessur, ...gesund } = geschont;
    const mitTitel = { ...s, drachen: { ...s.drachen, [geschont.id]: gesund } };
    const schild = szeneFuer('stall', mitTitel).schilder.find((x) => x.hotspot?.text.startsWith(geschont.rufname));
    expect(schild?.zeichen).toBe(ehrentitel(mitTitel, geschont.id).length ? 'pokal' : undefined);
    expect(box.meldung).toBe(schonungsGrund(s, geschont.id));
  });
});

describe('Kennungen von Kern und Darstellung', () => {
  it('Zeichen, feine Zeichen, Kommandos und Bänder sind in beiden Paketen dieselben', () => {
    const sortiert = (xs: readonly string[]) => [...xs].sort();
    expect(sortiert(KAMPF_ZEICHEN)).toEqual(sortiert(Object.keys(ZEICHEN)));
    expect(sortiert(KAMPF_FEINE_ZEICHEN)).toEqual(sortiert(Object.keys(FEINE_ZEICHEN)));
    expect(sortiert(KAMPF_KOMMANDOS)).toEqual(sortiert(KOMMANDOS));
    expect(sortiert(BAND_ORTE)).toEqual(sortiert(BAND_REIHENFOLGE));
  });
});

describe('Tafel des Richters', () => {
  const namen = { eigen: 'Aschklaue', gegner: 'Sturmschweif' };
  const ohne = { eigen: 0, gegner: 0 };

  it('nennt nach jedem Gang den Drachen, der den Punkt bekommt, bei Namen (auch im Zweispieler-Kampf nie „dich“)', () => {
    expect(gangTafel({ ausgang: 'gewonnen', schaden: ohne }, namen, 'baender')).toEqual({ fuer: 'eigen', titel: 'Punkt für', wert: 'Aschklaue' });
    expect(gangTafel({ ausgang: 'verloren', schaden: ohne }, namen, 'baender')).toEqual({ fuer: 'gegner', titel: 'Punkt für', wert: 'Sturmschweif' });
    expect(gangTafel({ ausgang: 'verloren', schaden: { eigen: 40, gegner: 0 } }, namen, 'ko')).toEqual({ fuer: 'gegner', titel: 'Treffer für', wert: 'Sturmschweif' });
  });

  it('sagt ohne Punkt, was geschah; gab es Streifschaden, heißt es nicht „Kein Treffer“', () => {
    expect(gangTafel({ ausgang: 'standgehalten', schaden: ohne }, namen, 'baender')).toEqual({ fuer: 'keiner', titel: 'Kein Punkt', wert: 'Beide halten stand' });
    expect(gangTafel({ ausgang: 'standgehalten', schaden: { eigen: 5, gegner: 7 } }, namen, 'ko')).toEqual({ fuer: 'keiner', titel: 'Schlagabtausch', wert: 'Beide halten stand' });
    expect(gangTafel({ ausgang: 'standgehalten', schaden: { eigen: 0, gegner: 7 } }, namen, 'ko').titel).toBe('Streiftreffer');
    expect(gangTafel({ ausgang: 'abgewartet', schaden: ohne }, namen, 'ko')).toEqual({ fuer: 'keiner', titel: 'Kein Treffer', wert: 'Beide warten ab' });
  });

  it('nennt am Ende den Sieger oder das Unentschieden', () => {
    expect(endTafel('eigen', namen)).toEqual({ fuer: 'eigen', titel: 'Sieg für', wert: 'Aschklaue' });
    expect(endTafel('gegner', namen).wert).toBe('Sturmschweif');
    expect(endTafel('keiner', namen)).toEqual({ fuer: 'keiner', titel: 'Kampf zu Ende', wert: 'Unentschieden' });
  });
});
