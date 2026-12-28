/**
 * Der Graph der Abenteuer (ADR 0065): Kein Text nennt etwas, von dem der Spieler auf irgendeinem Weg dorthin noch nichts
 * wissen kann, und jede Szene ist zu erreichen.
 */
import { describe, expect, it } from 'vitest';
import { AUSFLUG_SZENEN, ERZAEHLWISSEN, ERZAEHLWISSEN_IDS, type ErzaehlwissenDef, GERUECHT_IDS, erreichbar, erzaehltexte, wissensluecken } from '../../src/index.ts';
import { WARTET_AUF, type HinweisFassung } from '../../src/spiel/daten/abenteuerketten.ts';

describe('Graph der Abenteuer', () => {
  const alles = erreichbar();

  it('jede Szene, jede ihrer abschließenden Stationen und jedes Gerücht ist zu erreichen', () => {
    expect(AUSFLUG_SZENEN.map((x) => x.id).filter((id) => !alles.szenen.has(id))).toEqual([]);
    const abschliessend = AUSFLUG_SZENEN.filter((x) => x.wahl.some((w) => w.ergebnis.schliesstAb)).map((x) => x.id);
    expect(abschliessend.filter((id) => !alles.abgeschlossen.has(id))).toEqual([]);
    expect(GERUECHT_IDS.filter((g) => !alles.geruechte.has(g))).toEqual([]);
  });

  it('kein Text setzt voraus, was der Spieler dort noch nicht wissen kann', () => {
    expect(wissensluecken().map((x) => `${x.ort} nennt „${ERZAEHLWISSEN[x.wissen].name}“ zu früh: ${x.text}`)).toEqual([]);
  });

  it('die Prüfung greift: Ohne die einführende Szene fiele jedes Thema auf', () => {
    const texte = erzaehltexte(alles);
    for (const id of ERZAEHLWISSEN_IDS) {
      const def: ErzaehlwissenDef = ERZAEHLWISSEN[id];
      for (const ort of def.eingefuehrtDurch) {
        const dort = texte.filter((x) => (ort.includes('/') ? x.ort === ort : x.ort.startsWith(`${ort}/`)));
        // Das Merkmal steht dort im Text oder im Gerücht, das die Wahl bringt.
        const [szene, wahl] = ort.split('/wahl-');
        const def0 = AUSFLUG_SZENEN.find((x) => x.id === szene);
        const geruechte = def0?.wahl.filter((_, i) => wahl === undefined || i === Number(wahl) - 1).map((w) => w.ergebnis.geruecht) ?? [];
        const genannt = dort.some((x) => def.merkmal.test(x.text)) || texte.some((x) => geruechte.some((g) => x.ort === `geruecht:${g}`) && def.merkmal.test(x.text));
        expect(genannt, `${id}: ${ort}`).toBe(true);
      }
      for (const ort of def.vorabGenannt ?? []) expect(texte.some((x) => x.ort === ort && def.merkmal.test(x.text)), `${id}: ${ort}`).toBe(true);
    }
  });

  it('jeder Hinweis auf ein anderes Abenteuer hat eine letzte Fassung ohne Bedingung', () => {
    for (const [station, fassungen] of Object.entries<readonly HinweisFassung[]>(WARTET_AUF)) {
      expect(fassungen.at(-1)?.wenn, station).toEqual([]);
    }
  });
});
