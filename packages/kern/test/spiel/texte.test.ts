import { describe, expect, it } from 'vitest';
import {
  ABENTEUER, ABENTEUER_TEXTE, AMTLICHER_GRUSS, AUSFLUG_SZENEN, GEGENSTAENDE, GERUECHTE, KARTE_LESEN_GRUENDE, PROBEN_KULISSEN, SCHATZSUCHEN, AUSFLUGSZIELE, BEMERKENSWERTE_MUTATIONEN, BINDUNGSMOMENT_MOEGLICHKEIT, BINDUNGSMOMENTE,
  BRIEF_ANREDE, BRIEF_TON, type Brief, type BriefArt, EIGENHEITEN, GEBAEUDE, GERAETE, HALT_TEXTE, HALTER, type Spielstand,
  type StartErgebnis, TAG_ARTEN, VORHABEN, TECHNIKEN, beendeWoche, briefAnrede, briefTon, eigeneDrachen,
  festtageImJahr, festtagInWoche, lebensendeAlter, meldeFarbschlagAn, neuesSpiel, pruefeAusbau, pruefeAusbrueten, pruefeAusflug,
  pruefeBehalten, pruefeBesondererTag, pruefeEintragung, pruefeGeraetekauf, pruefeKauf, pruefeName,
  pruefeRuhestand, pruefeStart, pruefeTechnik, pruefeVermittlung, pruefeVerpaarung, pruefeWeiter,
  setzeGenotyp, startaussicht, trageInZuchtbuchEin, waehleImAusflug, EXPEDITIONEN, EXPEDITION_IDS, WILDFANGREISE, type Drache, type ExpeditionDef, EXPEDITION_TEXTE, WERKBANK_TEXTE, REZEPTE,
  beauftrageUmdekorieren, erstatteUmdekorieren, liefereEntwuerfe, meldePortraet,
  brecheAuf, einladungsDisziplin, FESTTAGE, RIVALEN_BRIEFE, RIVALEN_VORSTELLUNG, AUFTRAGGEBER, DECK_ANFRAGER, beiGestuet, ART_GENITIV,
} from '../../src/index.ts';
import type { GebaeudeId, GeraetId } from '../../src/index.ts';
import { spiele } from '../../werkzeuge/spieler.ts';
import { ehrengastKandidat, aendereDrache, fuegeTierHinzu, leeresGestuet, reich, wochen } from './hilfen.ts';

/**
 * Textregeln (ADR 0016, design/oberflaeche/texte-und-hilfen.md), mit etwas Luft: Briefe erzählen kurz (etwa 60 Wörter),
 * Halt-Texte und Gründe sind ein kurzer Satz (etwa zwölf Wörter), Beschreibungen ein Satz, Ausflugsszenen etwa 80
 * Wörter, Wahlen höchstens fünf, Ergebnisse etwa 30. Folgen stehen als kurze Zeilen unter dem Brief.
 */

/** Wörter ohne Briefschluss (Grußformel und Name in den letzten beiden Zeilen eines Absatzes zählen mit). */
function woerter(text: string): number {
  // Was hinter `|` im Platzhalter steht, sagt nur die Aufnahme (ADR 0059)
  return text.replace(/\{(\w+)\|[^}]*\}/g, '{$1}').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
}

/** Sätze: Satzzeichen, auf die ein Großbuchstabe oder das Ende folgt (Doppelpunkte zählen nicht). */
function saetze(text: string): number {
  return text.trim().split(/[.!?](?=\s+[„"]?\p{Lu}|\s*$)/u).filter((s) => s.trim() !== '').length;
}

const BRIEF_WOERTER: Readonly<Record<BriefArt, number>> = {
  zeitraum: 70, einladung: 65, urkunde: 50, verband: 60, ehrung: 50, abschied: 70, mitteilung: 65,
  schlupfbrief: 60, halterbrief: 50, bindungsmoment: 70, unterwegs: 60, rueckkehr: 70, rivale: 60, auftrag: 75, deckanfrage: 65, abenteuerbrief: 80, ehreneinladung: 70, besuch: 60, vorhaben: 60, atelier: 60,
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
function sammle(): { briefe: Map<string, Brief>; halte: Set<string>; gruende: Set<string>; namen: Set<string> } {
  const briefe = new Map<string, Brief>();
  const namen = new Set<string>();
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
        namen.add(x.amHalt.gestuet.name);
        for (const d of Object.values(x.weiter.stand.drachen)) {
          namen.add(d.name);
          namen.add(d.rufname);
        }
        for (const h of x.weiter.halte) halte.add(h.text);
        pruefe(x.amHalt);
      },
    });
  }
  return { briefe, halte, gruende, namen };
}

let gesammelt: ReturnType<typeof sammle> | undefined;
/** Der Lauf ist teuer: einmal für alle Prüfungen dieser Datei. */
function lauf(): ReturnType<typeof sammle> {
  gesammelt ??= sammle();
  return gesammelt;
}

describe('Textregeln (ADR 0016)', () => {
  const { briefe, halte, gruende } = lauf();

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
    const mitFolgen = [...briefe.values()].filter((b) => b.art === 'urkunde' || b.art === 'zeitraum');
    expect(mitFolgen.every((b) => (b.folgen ?? []).length > 0)).toBe(true);
    expect(mitFolgen.filter((b) => b.art !== 'zeitraum').some((b) => /Preisgeld|Ruf [+]|Startgebühr|\d+ Gold/.test(b.text))).toBe(false);
  });

  it('Einladungen erzählen ohne Spielmechanik und werben abwechselnd (Spieltest 2, Nr. 23)', () => {
    const einladungen = [...briefe.entries()].filter(([, b]) => b.art === 'einladung').sort(([a], [b]) => a.localeCompare(b, 'de', { numeric: true }));
    expect(einladungen.length).toBeGreaterThan(8);
    for (const [, b] of einladungen) {
      expect(b.folgen ?? []).toEqual([]);
      expect(b.text, b.text).not.toMatch(/Ruf|Startgebühr|Gold|Liga|Preisgeld/);
      expect(b.text, b.text).toMatch(/Herzliche Grüße\nDas Festkomitee/);
    }
    // Der Höhepunkt (dritter Absatz nach Anrede und Festtagsanfang) zweier aufeinanderfolgender Einladungen desselben Laufs ist nie derselbe.
    const hoehepunkt = (b: Brief) => b.text.split('\n\n')[2]!.split('. ')[0];
    for (let i = 1; i < einladungen.length; i++) {
      const [ka, a] = einladungen[i - 1]!;
      const [kb, b] = einladungen[i]!;
      if (ka.split(':')[0] === kb.split(':')[0]) expect(hoehepunkt(b), b.text).not.toBe(hoehepunkt(a));
    }
  });

  it('die beworbene Disziplin wechselt von Einladung zu Einladung und wird an ihrem Fest ausgetragen, über viele Jahre', () => {
    let vorige: string | null = null;
    const gesehen = new Set<string>();
    for (let jahr = 1; jahr <= 12; jahr++) {
      FESTTAGE.forEach((def, nr) => {
        const d = einladungsDisziplin(jahr, nr);
        expect(d).not.toBe(vorige);
        if (def.kampf === 'frei') expect(d).not.toBe('kampf');
        gesehen.add(`${nr}:${d}`);
        vorige = d;
      });
    }
    // dasselbe Fest wirbt über die Jahre für verschiedene Disziplinen
    for (let nr = 0; nr < FESTTAGE.length; nr++) expect([...gesehen].filter((x) => x.startsWith(`${nr}:`)).length).toBeGreaterThan(1);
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
    for (const t of Object.values(HALT_TEXTE)) {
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
      ...Object.values(TAG_ARTEN).map((t) => t.beschreibung),
      ...Object.values(VORHABEN).map((v) => v.beschreibung),
      ...Object.values(GEBAEUDE).flatMap((g) => g.stufen.map((x) => x.beschreibung)),
      ...Object.values(GERAETE).map((g) => g.zeigt),
      ...HALTER.map((h) => h.profil),
      ...BEMERKENSWERTE_MUTATIONEN.map((m) => m.text),
      ...Object.values(AUSFLUGSZIELE).map((z) => z.beschreibung),
      ...Object.values(TECHNIKEN).flatMap((t) => [t.beschreibung, t.anwendungText, ...(t.wirkung.art === 'handhabung' ? [t.wirkung.text] : [])]),
      ...Object.values(BINDUNGSMOMENT_MOEGLICHKEIT),
      ...Object.values(GEGENSTAENDE).map((g) => g.beschreibung),
      ...Object.values(EXPEDITIONEN).flatMap((x: ExpeditionDef) => [x.beschreibung, ...Object.values(x.jeJahreszeit ?? {}).flatMap((f) => f.beschreibung ?? [])]),
    ];
    expect(texte.length).toBeGreaterThan(50);
    for (const t of texte) {
      expect(woerter(t), t).toBeLessThanOrEqual(BESCHREIBUNG_WOERTER);
      expect(saetze(t), t).toBeLessThanOrEqual(1);
      expect(t, t).not.toMatch(/[()]/);
    }
  });

  it('Abenteuer: Sperrgründe ein kurzer Satz, Namen kurz', () => {
    for (const g of [...Object.values(ABENTEUER_TEXTE), ...Object.values(KARTE_LESEN_GRUENDE), ...Object.values(EXPEDITION_TEXTE), ...Object.values(WERKBANK_TEXTE)]) {
      expect(woerter(g), g).toBeLessThanOrEqual(GRUND_WOERTER);
      expect(saetze(g), g).toBe(1);
    }
    const namen = [
      ...Object.values(GEGENSTAENDE).map((g) => g.name), ...Object.values(SCHATZSUCHEN).map((x) => x.name),
      ...Object.values(ABENTEUER).map((a) => a.name),
      ...Object.values(PROBEN_KULISSEN).map((k) => k.name), ...Object.values(EXPEDITIONEN).map((x) => x.name),
      ...Object.values(REZEPTE).map((r) => r.name),
      ...Object.values(EXPEDITIONEN).flatMap((x) => Object.values(x.frage.antworten)),
    ];
    for (const n of namen) expect(woerter(n), n).toBeLessThanOrEqual(5);
  });

  it('Ausflugsszenen, Wahlen, Ergebnisse und Bindungsmomente bleiben kurz', () => {
    for (const sz of AUSFLUG_SZENEN) {
      expect(woerter(sz.text), sz.text).toBeLessThanOrEqual(SZENE_WOERTER);
      for (const w of sz.wahl) {
        expect(woerter(w.text), w.text).toBeLessThanOrEqual(WAHL_WOERTER);
        expect(woerter(w.ergebnis.text), w.ergebnis.text).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
        if (w.misslungen) expect(woerter(w.misslungen.text), w.misslungen.text).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
      }
    }
    // Gerüchte erzählen kurz wie ein Ergebnis.
    for (const g of Object.values(GERUECHTE)) expect(woerter(g.text), g.text).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
    const tage = [
      ...Object.values(TECHNIKEN).flatMap((t) => (t.lernweg.weg === 'uebung' ? t.lernweg.uebung : [t.lernweg.gelernt])),
    ];
    for (const t of tage) expect(woerter(t), t).toBeLessThanOrEqual(ERGEBNIS_WOERTER);
    for (const stufe of Object.values(BINDUNGSMOMENTE)) {
      for (const t of Object.values(stufe.szenen)) expect(woerter(t), t).toBeLessThanOrEqual(BRIEF_WOERTER.bindungsmoment);
    }
  });
});

// ---------------------------------------------------------------- Ton der Briefe

/**
 * Ton der Briefe (Texte und Hilfen, „Ton der Briefe“; Entscheidung vom 2026-11-13): Amtliche Briefe siezen und sind
 * gehoben formuliert, Alltagsbriefe duzen. In keinem Brief steht Umgangssprache.
 */

/** Umgangssprachliche Wörter und Wendungen (Regex-Quellen, ganze Wörter, ohne Groß- und Kleinschreibung zu beachten). */
const UMGANGSSPRACHE: readonly string[] = [
  'super', 'toll', 'tolle[nmrs]?', 'okay', 'ok', 'cool', 'krass', 'geil', 'mega', 'prima', 'hey', 'hallo', 'naja', 'nö',
  'jo', 'wow', 'quatsch', 'kram', 'kumpel', 'kriegen', 'kriegst', 'kriegt', 'gekriegt', 'gucken', 'guck', 'kucken',
  'pennen', 'futtern', 'stibitz\\p{L}*', 'gemopst', 'mopsen', 'kapieren', 'kapiert', 'mal eben', 'schau mal', 'echt jetzt',
  'voll gut', 'stell dir vor', 'ne\\?',
];
/** Wörter, die zugleich Begriffe des Spiels sind („offene Klasse“): nur klein geschrieben umgangssprachlich. */
const UMGANGSSPRACHE_KLEIN: readonly string[] = ['klasse', 'spitze'];

const BUCHSTABE = '\\p{L}';
const wort = (quelle: string, flags = 'iu') => new RegExp(`(?<!${BUCHSTABE})(?:${quelle})(?!${BUCHSTABE})`, flags);
const UMGANGSSPRACHE_RE = [...UMGANGSSPRACHE.map((w) => wort(w)), ...UMGANGSSPRACHE_KLEIN.map((w) => wort(w, 'u')), /(?:^|[.!?]\s+)Na,/u, /[!?]{2,}/u];
const DU_RE = wort('du|dich|dir|dein|deine|deinen|deinem|deiner|deines|euch|euer|eure|euren|eurem|eurer');
/** Sie-Anrede mitten im Satz (am Satzanfang kann „Sie“ auch „sie“ heißen). */
const SIE_MITTEN_RE = /(?<![.!?:„]\s*|^\s*|\n\s*)(?<!\p{L})(?:Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer|Ihres)(?!\p{L})/u;

/** Text ohne Zitate in „…“ und ohne Namen (Drachen, Gestüte), damit sie die Prüfung nicht stören. */
function ohneNamenUndZitate(text: string, namen: ReadonlySet<string>): string {
  let t = text.replace(/„[^“]*“/gu, '„…“');
  for (const n of [...namen].sort((a, b) => b.length - a.length)) if (n.length > 1) t = t.split(n).join('Name');
  return t;
}

function umgangssprache(text: string): string | null {
  for (const re of UMGANGSSPRACHE_RE) {
    const m = re.exec(text);
    if (m) return m[0];
  }
  return null;
}

/** Ein erfundener eigener Sieg mit Bestwert (wie im Test der Jahreswertung): im Rennen die kürzeste Zeit, sonst die meisten Punkte. */
function ergebnis(veranstaltungId: string, woche: number): StartErgebnis {
  const [, , liga, disziplin] = veranstaltungId.split('-');
  return {
    startId: `S-${veranstaltungId}`, veranstaltungId, veranstaltung: 'Probe', liga: liga as StartErgebnis['liga'], disziplin: disziplin as StartErgebnis['disziplin'],
    festtag: veranstaltungId.split('-').slice(0, 2).join('-'), meisterschaft: false, fuehrung: 'personal', drachenId: 'T1', woche, p: 0.5,
    quelleP: 'coach', ergebnis: disziplin === 'rennen' ? 1 : 999, platz: 1, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
  };
}

/**
 * Briefe, die in zwei Spieljahren selten oder nie vorkommen: Farbschlag (Urkunde und Bescheid), Abschied im Gestüt
 * und beim Halter, Erfolgsbriefe der Halter, Ehrungen mit einer und mit mehreren Auszeichnungen.
 */
function seltene(): { briefe: Brief[]; namen: Set<string> } {
  const briefe: Brief[] = [];
  const namen = new Set<string>();
  const merke = (s: Spielstand) => {
    briefe.push(...s.post);
    namen.add(s.gestuet.name);
    for (const d of Object.values(s.drachen)) {
      namen.add(d.name);
      namen.add(d.rufname);
    }
  };
  // Farbschlag: drei reinerbige Tiere aus zwei Generationen (wie im Farbschlag-Test); einmal mischerbig getarnt.
  for (const getarnt of [false, true]) {
    let s = reich(leeresGestuet(getarnt ? 4 : 1));
    const start = { herkunft: 'start' as const };
    const g = { ALB: ['a', 'a'] };
    const a = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: 'weiblich', alter: 100, aenderung: start });
    const b = fuegeTierHinzu(a.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 100, aenderung: start });
    const c = fuegeTierHinzu(b.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 100, aenderung: { herkunft: 'markt' } });
    const k1 = fuegeTierHinzu(c.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 60, mutter: a.id, vater: b.id, genotypen: g });
    const k2 = fuegeTierHinzu(k1.stand, { art: 'funkendrache', geschlecht: 'maennlich', alter: 60, mutter: a.id, vater: b.id, genotypen: g });
    const e = fuegeTierHinzu(k2.stand, { art: 'funkendrache', geschlecht: 'weiblich', alter: 30, mutter: k1.id, vater: c.id, genotypen: g });
    s = aendereDrache(e.stand, k2.id, { status: 'halter', beiHalter: { id: 'imker-bode', seit: 0, weg: 'vermittelt' } });
    s = trageInZuchtbuchEin(s, k2.id);
    if (getarnt) {
      s = aendereDrache(s, e.id, { genom: setzeGenotyp(s.drachen[e.id]!.genom, 'ALB', ['A', 'a']), zertifikate: [{ typ: 'reinerbig', locus: 'ALB', allel: 'a' }] });
    }
    merke(meldeFarbschlagAn(s, { art: 'funkendrache', locus: 'ALB', allel: 'a', name: 'Schneegold' }).stand);
  }
  // Abschied im Gestüt und beim Halter (eingetragen).
  {
    let s = leeresGestuet(6);
    const greis = fuegeTierHinzu(s, { geschlecht: 'weiblich', alter: 0 });
    const alt = fuegeTierHinzu(greis.stand, { art: 'funkendrache', geschlecht: 'maennlich' });
    s = aendereDrache(alt.stand, alt.id, { status: 'halter', beiHalter: { id: 'pfarrer-anselm', seit: 0, weg: 'ei' } });
    s = trageInZuchtbuchEin(s, alt.id);
    for (const id of [greis.id, alt.id]) s = aendereDrache(s, id, { geschluepft: s.woche - lebensendeAlter(s.drachen[id]!) + 1, titel: [{ art: 'sieger' as const, festtag: 14, liga: 'dorf' as const, disziplin: 'schau' as const, rennklasse: null }] });
    merke(beendeWoche(s).stand);
  }
  // Erfolgsbriefe der Halter: zwölf eingetragene Tiere, ein Jahr (wie im Halter-Test).
  {
    let s = reich(leeresGestuet(11));
    for (let i = 0; i < 12; i++) {
      const t = fuegeTierHinzu(s, { art: 'funkendrache', geschlecht: i % 2 ? 'weiblich' : 'maennlich', alter: 60 });
      s = trageInZuchtbuchEin(aendereDrache(t.stand, t.id, { status: 'halter', beiHalter: { id: HALTER[i % HALTER.length]!.id, seit: 0, weg: 'ei' } }), t.id);
    }
    merke(wochen(s, 24));
  }
  // Ehrungen: eine Auszeichnung (jede Dorfschau gewonnen) und mehrere (dazu jedes Dorfrennen).
  for (const disziplinen of [['schau'], ['schau', 'rennen']]) {
    const basis: Spielstand = { ...leeresGestuet(6), woche: 23 };
    const siege = festtageImJahr(1).flatMap((f) => f.veranstaltungen.filter((v) => v.liga === 'dorf' && disziplinen.includes(v.disziplin)))
      .map((v) => ergebnis(v.id, v.woche));
    merke(beendeWoche({ ...basis, wettbewerb: { ...basis.wettbewerb, ergebnisse: siege } }).stand);
  }
  // Expeditionen (Teil 3): jede einmal mit einem starken und einmal mit einem schwachen Drachen, Brief von unterwegs und Rückkehr.
  for (const entwicklung of [1, 0]) {
    let s = reich(leeresGestuet(7));
    const t = fuegeTierHinzu(s, { art: 'glutdrache', geschlecht: 'weiblich', entwicklung, aenderung: { bindung: 60, rufname: 'Glut' } });
    s = { ...t.stand, ausfluege: { ...t.stand.ausfluege, geruechte: ['kristallhoehlen', 'gletscher', 'wildweiden'], gegenstaende: ['seil', 'proviant', 'laterne', 'fernrohr'] } };
    s = { ...s, ausfluege: { ...s.ausfluege, erlebt: { 'wrack-ebbe': { anzahl: 1, ersteWoche: 0, ersterDrache: t.id, gewaehlt: [0], abgeschlossen: 0 } } } };
    s = { ...s, gebaeude: { ...s.gebaeude, stall: 3 }, gestuet: { ...s.gestuet, ruf: 80 } };
    for (const id of EXPEDITION_IDS) {
      const w = EXPEDITIONEN[id].wochen[0];
      if ((EXPEDITIONEN[id] as ExpeditionDef).wiederholbar) {
        // Wildfang-Reisen (ADR 0051): erst nach den wilden Weiden, nur mit trainiertem Begleiter.
        const trainiert = Object.fromEntries(Object.keys(s.drachen[t.id]!.entwicklung).map((k) => [k, entwicklung === 1 ? 1 : WILDFANGREISE.mindestTraining])) as Drache['entwicklung'];
        s = aendereDrache(s, t.id, { entwicklung: trainiert, bindung: 60 });
        s = { ...s, expeditionen: { ...s.expeditionen, erlebt: { ...s.expeditionen.erlebt, wildweiden: { versuche: 1, ersteWoche: 0, ersterDrache: t.id, gelungen: 0 } } } };
      }
      s = brecheAuf(aendereDrache(s, t.id, { erschoepfung: 0 }), id, t.id, w);
      for (let i = 0; i < w; i++) s = beendeWoche(s).stand;
    }
    merke(s);
  }
  // Briefe der Malerin (ADR 0010): fertige Entwürfe, gescheiterter Auftrag, Porträt.
  {
    const bestellt = beauftrageUmdekorieren(reich(neuesSpiel(5)), 'trophaeenzimmer', 'ansicht', 'Kupfer und Glas');
    merke(liefereEntwuerfe(bestellt, true));
    merke(erstatteUmdekorieren(bestellt, true));
    merke(meldePortraet(bestellt, eigeneDrachen(bestellt)[0]!.id));
  }
  // Abenteuerbrief: Postmeister Fritz dankt nach der letzten Station der Drachenpost.
  {
    const s = neuesSpiel(5);
    const drachenId = eigeneDrachen(s)[0]!.id;
    const inDerPoststube = { ...s, zuwendung: { ...s.zuwendung, ausflug: { drachenId, ziel: 'wald' as const, szene: 'post-poststube', woche: s.woche } } };
    merke(waehleImAusflug(inDerPoststube, 0).stand);
  }
  // Einladung an den Hof (ADR 0047).
  merke(beendeWoche(ehrengastKandidat().s).stand);
  return { briefe, namen };
}

describe('Ton der Briefe', () => {
  const gelaufen = lauf();
  const selten = seltene();
  const namen = new Set([...gelaufen.namen, ...selten.namen]);
  const alle = [...gelaufen.briefe.values(), ...selten.briefe];

  it('der Ton steht je Briefart an einer Stelle, mit Begründung', () => {
    for (const [art, t] of Object.entries(BRIEF_TON)) {
      expect(['amtlich', 'alltag'], art).toContain(t.ton);
      expect(t.grund.length, art).toBeGreaterThan(10);
    }
    expect(BRIEF_TON.urkunde.ton).toBe('amtlich');
    expect(BRIEF_TON.schlupfbrief.ton).toBe('alltag');
    expect(UMGANGSSPRACHE.length + UMGANGSSPRACHE_KLEIN.length).toBeGreaterThanOrEqual(20);
  });

  it('Briefe aller Arten haben ihren Ton', () => {
    const arten = new Set(alle.map((b) => b.art));
    for (const a of Object.keys(BRIEF_TON) as BriefArt[]) expect(arten, a).toContain(a);
    for (const b of alle) expect(b.ton, `${b.art}: ${b.betreff}`).toBe(BRIEF_TON[b.art].ton);
    // Beide Fassungen des Farbschlags, Abschied beim Halter, mehrere Ehrungen.
    expect(alle.some((b) => b.art === 'verband' && /Farbschlag/.test(b.betreff))).toBe(true);
    expect(alle.some((b) => b.art === 'urkunde' && /Farbschlag/.test(b.betreff))).toBe(true);
    expect(alle.some((b) => b.art === 'abschied' && b.halterId)).toBe(true);
    expect(alle.some((b) => b.art === 'ehrung' && /Wertungen/.test(b.text))).toBe(true);
    // Auch die seltenen Briefe bleiben kurz.
    for (const b of selten.briefe) expect(woerter(b.text), `${b.art}: ${b.text}`).toBeLessThanOrEqual(BRIEF_WOERTER[b.art]);
  }, 60000);

  it('amtliche Briefe siezen: keine du-Formen, die Anrede großgeschrieben', () => {
    const amtlich = alle.filter((b) => briefTon(b) === 'amtlich');
    expect(amtlich.length).toBeGreaterThan(10);
    for (const b of amtlich) {
      const t = ohneNamenUndZitate(`${b.betreff}\n${b.text}`, namen);
      expect(DU_RE.exec(t)?.[0], b.text).toBeUndefined();
      // Direkte Anrede mitten im Satz, großgeschrieben; „ihnen“ klein kommt in amtlichen Briefen nicht vor.
      expect(t, b.text).toMatch(SIE_MITTEN_RE);
      expect(t, b.text).not.toMatch(wort('ihnen', 'u'));
    }
    for (const b of amtlich.filter((x) => x.absender.startsWith('Verband') && x.art !== 'urkunde')) {
      expect(b.text, b.text).toMatch(new RegExp(`${AMTLICHER_GRUSS}\\n`));
    }
  });

  it('Alltagsbriefe duzen: keine Sie-Anrede', () => {
    const alltag = alle.filter((b) => briefTon(b) === 'alltag');
    expect(alltag.length).toBeGreaterThan(50);
    for (const b of alltag) {
      const t = ohneNamenUndZitate(`${b.betreff}\n${b.text}`, namen);
      expect(SIE_MITTEN_RE.exec(t)?.[0], b.text).toBeUndefined();
    }
    // Textbausteine der Daten, die im Lauf nicht alle vorkommen: Szenen und Titel der Bindungsmomente.
    for (const stufe of Object.values(BINDUNGSMOMENTE)) {
      for (const t of [stufe.titel, ...Object.values(stufe.szenen)]) expect(SIE_MITTEN_RE.exec(t)?.[0], t).toBeUndefined();
    }
  });

  it('kein Brief enthält Umgangssprache', () => {
    for (const b of alle) {
      expect(umgangssprache(ohneNamenUndZitate(`${b.betreff}\n${b.text}`, namen)), `${b.art}: ${b.betreff}\n${b.text}`).toBeNull();
    }
    const bausteine = [
      ...Object.values(BINDUNGSMOMENTE).flatMap((s) => [s.titel, ...Object.values(s.szenen)]),
      ...BEMERKENSWERTE_MUTATIONEN.map((m) => m.text),
      ...HALTER.flatMap((h) => [h.name, h.ort]),
    ];
    for (const t of bausteine) expect(umgangssprache(t), t).toBeNull();
    // Besonderheiten stehen auch in amtlichen Briefen: keine Anrede darin.
    for (const m of BEMERKENSWERTE_MUTATIONEN) {
      expect(DU_RE.exec(m.text)?.[0], m.text).toBeUndefined();
      expect(SIE_MITTEN_RE.exec(m.text)?.[0], m.text).toBeUndefined();
    }
    // Die Prüfung selbst greift.
    expect(umgangssprache('Das war super!')).toBe('super');
    expect(umgangssprache('Na, wie geht es?')).not.toBeNull();
    expect(umgangssprache('Mischlinge starten in der offenen Klasse.')).toBeNull();
    expect(DU_RE.exec('Wir freuen uns auf dich.')?.[0]).toBe('dich');
    expect(DU_RE.exec('Der Verband dankt Ihnen. Dudelsack und Direktor.')).toBeNull();
    expect(SIE_MITTEN_RE.exec('Sie fliegt nach Westen.')).toBeNull();
    expect(SIE_MITTEN_RE.exec('Wir danken Ihnen.')?.[0]).toBe('Ihnen');
  });

  it('Briefanreden nutzen den Züchternamen aus der Urkunde oder den Gestütsnamen (Spieltest 2, Nr. 15)', () => {
    const ohne = neuesSpiel(7, { gestuetName: 'Lindental' });
    const mit = neuesSpiel(7, { gestuetName: 'Lindental', zuechter: 'Clara Berg' });
    for (const art of Object.keys(BRIEF_TON) as BriefArt[]) {
      expect(BRIEF_ANREDE[art], art).toBeDefined();
    }
    expect(briefAnrede(ohne, 'verband')).toBe('Sehr geehrte Leitung des Gestüts Lindental,');
    expect(briefAnrede(mit, 'verband')).toBe('Guten Tag, Clara Berg,');
    expect(briefAnrede(ohne, 'einladung')).toBe('Liebe Freunde vom Lindental,');
    expect(briefAnrede(mit, 'einladung')).toBe('Guten Tag, Clara Berg,');
    expect(briefAnrede(ohne, 'mitteilung')).toBeNull();
    expect(briefAnrede(mit, 'mitteilung')).toBe('Guten Tag, Clara Berg,');
    expect(briefAnrede(mit, 'urkunde')).toBeNull();
    expect(briefAnrede(mit, 'ehrung')).toBeNull();
    expect(briefAnrede(mit, 'zeitraum')).toBeNull();
    expect(briefAnrede(mit, 'bindungsmoment')).toBeNull();
    // Willkommensbrief und erste Einladung übernehmen die Anrede.
    expect(mit.post[0]!.text.startsWith('Guten Tag, Clara Berg,\n\nWillkommen')).toBe(true);
    expect(ohne.post[0]!.text.startsWith('Willkommen')).toBe(true);
    const wocheMit = wochen(mit, 2);
    const einladung = wocheMit.post.find((b) => b.art === 'einladung');
    expect(einladung?.text.startsWith('Guten Tag, Clara Berg,\n\n')).toBe(true);
  });

  it('Audit-Schutz: statische Vorlagen von Rivalen, Haltern, Aufträgen und Abenteuern sind sauber und individuell', () => {
    // Alle Rivalen-Vorlagen (Briefe & Vorstellungen): keine Umgangssprache, keine Sie-Anrede, keine Klammern.
    for (const zug of Object.values(RIVALEN_BRIEFE)) {
      for (const fassungen of Object.values(zug)) {
        for (const v of fassungen) {
          const text = `${v.betreff}\n${v.text}`;
          expect(umgangssprache(text), text).toBeNull();
          expect(SIE_MITTEN_RE.exec(text)?.[0], text).toBeUndefined();
          expect(text, text).not.toMatch(/[()»«]/);
        }
      }
    }
    for (const zug of Object.values(RIVALEN_VORSTELLUNG)) {
      for (const v of Object.values(zug)) {
        const text = `${v.titel}\n${v.text}`;
        expect(umgangssprache(text), text).toBeNull();
        expect(text, text).not.toMatch(/[()»«]/);
      }
    }
    // Alle neun Halter haben eigene Schlupf-/Erfolgs-Akzente und Grüße ohne Umgangssprache.
    expect(new Set(HALTER.map((h) => h.schlupfSatz)).size).toBe(HALTER.length);
    expect(new Set(HALTER.map((h) => h.erfolgSatz)).size).toBe(HALTER.length);
    expect(new Set(HALTER.map((h) => h.gruss)).size).toBe(HALTER.length);
    for (const h of HALTER) {
      for (const t of [h.schlupfSatz, h.erfolgSatz, h.gruss]) {
        expect(umgangssprache(t), t).toBeNull();
        expect(SIE_MITTEN_RE.exec(t)?.[0], t).toBeUndefined();
      }
    }
    // Keine Guillemets in Ausflugsszenen und Abenteuer-Briefen; Abenteuer-Briefe tragen Gruß & Unterschrift.
    for (const sz of AUSFLUG_SZENEN) {
      expect(sz.text, sz.id).not.toMatch(/[»«]/);
      for (const w of sz.wahl) {
        expect(w.ergebnis.text, sz.id).not.toMatch(/[»«]/);
        if (w.ergebnis.brief) {
          expect(umgangssprache(w.ergebnis.brief.text), sz.id).toBeNull();
          expect(w.ergebnis.brief.text, sz.id).toMatch(/\n\n.+\n.+/);
        }
      }
    }
    // Farbschlag-Urkunde nutzt den korrekten Genitiv („des Funkendrachen“, nicht „des Funkendraches“).
    expect(ART_GENITIV.funkendrache).toBe('Funkendrachen');
    const farbschlagUrkunde = selten.briefe.find((b) => b.art === 'urkunde' && /Farbschlag/.test(b.betreff));
    expect(farbschlagUrkunde?.text).toContain('des Funkendrachen');
    // Ortspräposition für Deckanfragen und saubere Auftraggeber.
    expect(beiGestuet('Zwinger Tannenhang')).toBe('im Zwinger Tannenhang');
    expect(beiGestuet('Gestüt Birkengrund')).toBe('auf Gestüt Birkengrund');
    expect(beiGestuet('Weiherhof')).toBe('auf dem Weiherhof');
    expect(DECK_ANFRAGER.every((d) => beiGestuet(d.gestuet).length > d.gestuet.length)).toBe(true);
    expect(AUFTRAGGEBER.some((a) => /Ratshaus/.test(a.anlass))).toBe(false);
  });
});
