import { describe, expect, it } from 'vitest';
import {
  AUSFLUG_SZENEN, AUSFLUGSZIELE, BEMERKENSWERTE_MUTATIONEN, BINDUNGSMOMENT_MOEGLICHKEIT, BINDUNGSMOMENTE, type Brief,
  type BriefArt, EIGENHEITEN, GEBAEUDE, GERAETE, HALT_TEXTE, HALTER, type Spielstand, TAETIGKEITEN, TAG_TEXTE, TECHNIKEN,
  eigeneDrachen, festtagInWoche, pruefeAusbau, pruefeAusbrueten, pruefeAusflug, pruefeBehalten, pruefeBesondererTag,
  pruefeBrutpflege, pruefeEintragung, pruefeGeraetekauf, pruefeKauf, pruefeName, pruefeRuhestand, pruefeSchauvorbereitung,
  pruefeStart, pruefeTechnik, pruefeVermittlung, pruefeVerpaarung, pruefeWeiter, startaussicht,
} from '../../src/index.ts';
import type { GebaeudeId, GeraetId } from '../../src/index.ts';
import { spiele } from '../../werkzeuge/spieler.ts';

/**
 * Textregeln (ADR 0016, design/oberflaeche/texte-und-hilfen.md), mit etwas Luft: Briefe erzählen kurz (etwa 60 Wörter),
 * Halt-Texte und Gründe sind ein kurzer Satz (etwa zwölf Wörter), Beschreibungen ein Satz, Ausflugsszenen etwa 80
 * Wörter, Wahlen höchstens fünf, Ergebnisse etwa 30. Folgen stehen als kurze Zeilen unter dem Brief.
 */

/** Wörter ohne Briefschluss (Grußformel und Name in den letzten beiden Zeilen eines Absatzes zählen mit). */
function woerter(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
}

/** Sätze: Satzzeichen, auf die ein Großbuchstabe oder das Ende folgt (Doppelpunkte zählen nicht). */
function saetze(text: string): number {
  return text.trim().split(/[.!?](?=\s+[„"]?\p{Lu}|\s*$)/u).filter((s) => s.trim() !== '').length;
}

const BRIEF_WOERTER: Readonly<Record<BriefArt, number>> = {
  zeitraum: 70, wochenbrief: 70, einladung: 50, urkunde: 50, verband: 60, ehrung: 50, abschied: 70, mitteilung: 65,
  schlupfbrief: 60, halterbrief: 50, bindungsmoment: 70,
};
const FOLGE_WOERTER = 15;
const BERICHT_ZEILEN = 7;
const ZEILE_WOERTER = 16;
const HALT_WOERTER = 15;
const GRUND_WOERTER = 15;
const BESCHREIBUNG_WOERTER = 20;
const SZENE_WOERTER = 90;
const WAHL_WOERTER = 5;
const ERGEBNIS_WOERTER = 35;

/** Zwei Spieljahre mit dem simulierten Spieler: alle Briefe, Halt-Texte und Gründe, die dabei entstehen. */
function sammle(): { briefe: Map<string, Brief>; halte: Set<string>; gruende: Set<string> } {
  const briefe = new Map<string, Brief>();
  const halte = new Set<string>();
  const gruende = new Set<string>();
  const grund = (g: string | null) => {
    if (g) gruende.add(g);
  };
  const pruefe = (s: Spielstand) => {
    const eigene = eigeneDrachen(s);
    const f = festtagInWoche(s.woche);
    grund(pruefeBesondererTag(s));
    grund(pruefeWeiter(s));
    for (const g of Object.keys(GEBAEUDE) as GebaeudeId[]) grund(pruefeAusbau(s, g));
    for (const g of Object.keys(GERAETE) as GeraetId[]) grund(pruefeGeraetekauf(s, g));
    for (const a of s.markt.angebot) grund(pruefeKauf(s, a.id));
    for (const e of Object.keys(s.eier)) grund(pruefeAusbrueten(s, e));
    for (const d of eigene) {
      grund(pruefeRuhestand(s, d.id));
      grund(pruefeVermittlung(s, d.id));
      grund(pruefeBehalten(s, d.id));
      grund(pruefeSchauvorbereitung(s, d.id));
      grund(pruefeBrutpflege(s, d.id));
      grund(pruefeName(s, d.id, 'X'));
      grund(pruefeName(s, d.id, 'Funk3l'));
      for (const t of Object.keys(TECHNIKEN)) grund(pruefeTechnik(s, d.id, t));
      for (const z of Object.keys(AUSFLUGSZIELE)) grund(pruefeAusflug(s, d.id, z));
      for (const v of f?.veranstaltungen ?? []) {
        grund(pruefeStart(s, v.id, d.id));
        const a = startaussicht(s, v.id, d.id);
        grund(a.grund);
        halte.add(a.text);
      }
      for (const m of eigene) if (m.id !== d.id) grund(pruefeVerpaarung(s, d.id, m.id));
    }
    for (const d of Object.values(s.drachen).filter((x) => x.status === 'halter')) grund(pruefeEintragung(s, d.id));
  };
  for (const [seed, haltung] of [[2, 'bindung'], [3, 'zucht']] as const) {
    spiele(seed, { haltung, p: 0.55 }, {
      jahre: 2,
      schritt: (x) => {
        for (const st of [x.amHalt, x.nachZug, x.weiter.stand]) for (const b of st.post) briefe.set(`${seed}:${b.id}`, b);
        for (const h of x.weiter.halte) halte.add(h.text);
        pruefe(x.amHalt);
      },
    });
  }
  return { briefe, halte, gruende };
}

describe('Textregeln (ADR 0016)', () => {
  const { briefe, halte, gruende } = sammle();

  it('zwei Spieljahre erzeugen Briefe der wichtigen Arten', () => {
    const arten = new Set([...briefe.values()].map((b) => b.art));
    for (const a of ['mitteilung', 'zeitraum', 'einladung', 'urkunde', 'verband', 'ehrung', 'schlupfbrief', 'bindungsmoment'] as const) {
      expect(arten).toContain(a);
    }
    expect(gruende.size).toBeGreaterThan(20);
  }, 60000);

  it('Briefe sind kurz, ohne Klammern; Folgen stehen als kurze Zeilen darunter', () => {
    for (const b of briefe.values()) {
      expect(woerter(b.text), `${b.art}: ${b.text}`).toBeLessThanOrEqual(BRIEF_WOERTER[b.art]);
      expect(b.text, b.text).not.toMatch(/[()]/);
      expect(b.text, b.text).not.toMatch(/[{}]/);
      for (const f of b.folgen ?? []) {
        expect(woerter(f), f).toBeLessThanOrEqual(FOLGE_WOERTER);
        expect(f).not.toMatch(/[()\n]/);
      }
    }
    // Was ein Brief für das Spiel bedeutet, steht in den Folgen, nicht im Text.
    const mitFolgen = [...briefe.values()].filter((b) => b.art === 'urkunde' || b.art === 'einladung' || b.art === 'zeitraum');
    expect(mitFolgen.every((b) => (b.folgen ?? []).length > 0)).toBe(true);
    expect(mitFolgen.filter((b) => b.art !== 'zeitraum').some((b) => /Preisgeld|Ruf [+]|Startgebühr|\d+ Gold/.test(b.text))).toBe(false);
  });

  it('der Bericht über den Zeitraum hat wenige kurze Zeilen', () => {
    for (const b of [...briefe.values()].filter((x) => x.art === 'zeitraum')) {
      const zeilen = b.text.split('\n');
      expect(zeilen.length, b.text).toBeLessThanOrEqual(BERICHT_ZEILEN);
      for (const z of zeilen) expect(woerter(z), z).toBeLessThanOrEqual(ZEILE_WOERTER);
      expect(new Set(zeilen).size).toBe(zeilen.length);
    }
  });

  it('Halt-Texte und Einschätzungen sagen kurz, was ansteht', () => {
    expect(halte.size).toBeGreaterThan(10);
    for (const h of halte) {
      expect(woerter(h), h).toBeLessThanOrEqual(HALT_WOERTER);
      expect(h, h).not.toMatch(/[()]/);
    }
    for (const t of [...Object.values(HALT_TEXTE).filter((x) => typeof x === 'string'), ...Object.values(HALT_TEXTE.phasen)]) {
      expect(woerter(t), t).toBeLessThanOrEqual(12);
    }
  });

  it('Gründe sind ein Satz und sagen, was fehlt', () => {
    for (const g of gruende) {
      expect(woerter(g), g).toBeLessThanOrEqual(GRUND_WOERTER);
      expect(saetze(g), g).toBe(1);
      expect(g, g).not.toMatch(/[()]/);
    }
  });

  it('Beschreibungen in den Daten: ein Satz, was etwas ist oder tut', () => {
    const texte: string[] = [
      ...Object.values(EIGENHEITEN).flatMap((e) => [e.beschreibung, ...(e.wirkung ? [e.wirkung] : [])]),
      ...Object.values(TAETIGKEITEN).map((t) => t.beschreibung),
      ...Object.values(GEBAEUDE).flatMap((g) => g.stufen.map((x) => x.beschreibung)),
      ...Object.values(GERAETE).map((g) => g.zeigt),
      ...HALTER.map((h) => h.profil),
      ...BEMERKENSWERTE_MUTATIONEN.map((m) => m.text),
      ...Object.values(AUSFLUGSZIELE).map((z) => z.beschreibung),
      ...Object.values(TECHNIKEN).flatMap((t) => [t.beschreibung, t.anwendungText]),
      ...Object.values(BINDUNGSMOMENT_MOEGLICHKEIT),
    ];
    expect(texte.length).toBeGreaterThan(50);
    for (const t of texte) {
      expect(woerter(t), t).toBeLessThanOrEqual(BESCHREIBUNG_WOERTER);
      expect(saetze(t), t).toBeLessThanOrEqual(1);
      expect(t, t).not.toMatch(/[()]/);
    }
  });

  it('Ausflugsszenen, Wahlen, Ergebnisse und Bindungsmomente bleiben kurz', () => {
    for (const sz of AUSFLUG_SZENEN) {
      expect(woerter(sz.text), sz.text).toBeLessThanOrEqual(SZENE_WOERTER);
      for (const w of sz.wahl) {
        expect(woerter(w.text), w.text).toBeLessThanOrEqual(WAHL_WOERTER);
        expect(woerter(w.ergebnis.text), w.ergebnis.text).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
      }
    }
    const tage = [
      TAG_TEXTE.brutpflegeEi.text, TAG_TEXTE.brutpflegeJungtier.text, ...TAG_TEXTE.schauvorbereitung.text,
      ...Object.values(TECHNIKEN).flatMap((t) => t.uebung),
    ];
    for (const t of tage) expect(woerter(t), t).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
    for (const stufe of Object.values(BINDUNGSMOMENTE)) {
      for (const t of Object.values(stufe.szenen)) expect(woerter(t), t).toBeLessThanOrEqual(BRIEF_WOERTER.bindungsmoment);
    }
  });
});
