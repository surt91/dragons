/**
 * Proben in Abenteuern (design/systeme/abenteuer.md, „Proben, sparsam“): Eine Wahl in einer Ausflugsszene kann eine
 * Probe verlangen. Ablauf für die App, während der Ausflug auf die Wahl wartet:
 *   1. `ausflugsProbe(stand, wahl)` – die Aufgabe des Minispiels (reine Abfrage, fest je Spiel, Szene und Versuch)
 *   2. Minispiel spielen oder abwählen („Der Drache schafft es allein“)
 *   3. `waehleImAusflug(stand, wahl, ausfuehrung)` mit `{ zeit }`, `{ punkte }`, `{ gefallen }`, `{ grabung }` oder `'allein'`
 *
 * - **Kurze Fassungen vorhandener Minispiele** (`PROBEN_KULISSEN`): ein Rennen auf den ersten Sekunden einer Strecke, ein
 *   Zielschießen mit wenigen Zielen. Die Probe gelingt, wenn das Ergebnis mindestens so gut ist wie die Schwelle: das
 *   Ergebnis eines Bezugsdrachen mit allen Werten gleich der Schwierigkeit bei einem sauberen Lauf (`P_SAUBER`). Die
 *   Werte des Drachen zählen also, gute Führung gleicht einen schwächeren Drachen aus.
 * - **Alle Ziele** (ADR 0045, Ranken und Laternen): Statt einer Punktzahl müssen alle stehenden Ziele fallen; ein Ziel
 *   fällt bei einem Treffer ab dem Mindest-Ring (aus der Schwierigkeit, `mindestRingDerProbe`), und der Drache hat eine
 *   feste Zahl Schüsse. Allein schießt ein simulierter Schütze mit der Führungsgüte des Assistenzmodus auf derselben
 *   Aufgabe (`alleinGefallen`); Einschätzung und Ausgang allein kommen aus diesem einen Lauf.
 * - **Abgewählt** läuft der Drache mit der Führungsgüte des Assistenzmodus (`ASSISTENZ_P`, ADR 0021): ein simulierter
 *   Lauf zwischen den Bezugsläufen seines Drachen.
 * - **„Karte lesen“** an der Grabungsstelle einer Schatzsuche (`minispiele/kartelesen.ts`): Die Karte ist fest je Spiel
 *   und Schatzsuche; welche Hinweise der Spieler hat, folgt aus Gegenständen und Gerüchten; die Spürnase des Drachen
 *   (Intelligenz) und frühere Versuche schließen falsche Stellen aus.
 * - **Scheitern ist nie endgültig:** Frühere Versuche geben einen kleinen, gedeckelten Erfahrungsbonus (`PROBE`, kein
 *   Nachlass im Grauschwinge-Finale) bzw. schließen beim „Karte lesen“ falsche Stellen aus (`KARTE_LESEN.ausschlussJeVersuch`).
 *   Gespeichert wird dafür nichts: Der Versuch ist die Zahl der Male, die die Szene schon erlebt wurde (`stand.ausfluege.erlebt`).
 */
import { ABENTEUER_TEXTE, GEGENSTAENDE } from './daten/abenteuer.ts';
import { type AusflugProbeDef, type AusflugSzeneDef, wahlAn } from './daten/ausfluege.ts';
import {
  KAMPF_PUNKTE, KARTE_LESEN, PROBE, PROBEN_KULISSEN, RENNLAUF, type ProbenAufgabeDef, type ProbenDisziplin, type ProbenKulisse, type ProbenMass,
} from './daten/minispiele.ts';
import type { GrauschwingeStaerke } from './daten/grauschwinge.ts';
import { grauschwingeStaerke } from './grauschwinge.ts';
import { type Kampfaufgabe, type KampfZug, erzeugePilot, kampfVerlauf, spieleKampf } from './minispiele/kampf.ts';
import { kaempfer, kampfattributeVon, kampfwerte } from './wettbewerb-kampf.ts';
import {
  AUSFLUG_SZENEN, type HinweisQuelle, SCHATZSUCHEN, SCHATZSUCHE_DER_SZENE, type SchatzsucheDef, type SchatzsucheId, quelleAlsVoraussetzung,
} from './daten/schatzsuchen.ts';
import { ASSISTENZ_P, RENNKLASSEN, type Rennwerte, type Zielwerte } from './daten/wettbewerb.ts';
import type { Veranstaltung } from './festtage.ts';
import { begrenzteMap, fuelleText, kannFliegen, phaenotypVon } from './grundlagen.ts';
import { P_SAUBER } from './minispiele/fuehrung.ts';
import {
  type KartenAufgabe, type Lage, type Schatzkarte, erzeugeSchatzkarte, grabeAllein, kartenAufgabe, pruefeGrabung, spuernase, trifft,
} from './minispiele/kartelesen.ts';
import { type Bezugszeiten, type Fahrwerte, type Strecke, bezugszeiten, erzeugeStrecke, fahrwerte } from './minispiele/rennlauf.ts';
import { type Bezugspunkte, erzeugeGegnerSchuetze, erzeugeStand, gefalleneZiele, simuliere, uebrigeSchuesse } from './minispiele/schiessstand.ts';
import { voraussetzungErfuellt } from './voraussetzungen.ts';
import { besserAls } from './wettbewerb-einheit.ts';
import { aufgabenSeed, alsLeistung, ergebnisBeiP, schiessbezug } from './wettbewerb-leistung.ts';
import {
  basiswert, direktesErgebnis, korridorEinfluesse, rennwert, startFahrwerte, startZielwerte, verschiebung,
} from './wettbewerb-wertung.ts';
import { WINDSTILL, type Zielschiessaufgabe, zieleAufstellen, zielfuehrung, zielscheiben, zielwind } from './zielschiessen.ts';
import { type Drache, type Rennklasse, type Spielstand, Spielfehler } from './typen.ts';

// ---------------------------------------------------------------- Typen

/** Wie eine Probe ausgeführt wurde: gespielt (Rennzeit, Punkte, Kampf-Züge, Grabungsstelle), abgewählt oder begonnen und aufgegeben. */
export type ProbenAusfuehrung =
  | 'allein'
  | 'aufgegeben'
  | { readonly zeit: number }
  | { readonly punkte: number }
  | { readonly gefallen: number }
  | { readonly zuege: readonly KampfZug[] }
  | { readonly grabung: Lage };

/** Wie es allein aussieht: leicht (mit Abstand), machbar (knapp), schwer (allein misslingt sie). */
export type ProbenEinschaetzung = 'leicht' | 'machbar' | 'schwer';

interface ProbeBasis {
  /** Name der Probe („Durch die Schlucht“, „Karte lesen“). */
  readonly name: string;
  /** Frühere Versuche an dieser Szene (0 beim ersten Mal). */
  readonly versuch: number;
}

/** Aufgabe einer Probe in einer Disziplin, mit Bezug des Drachen und der Schwelle (in der Einheit der Disziplin). */
export type DisziplinProbe = ProbeBasis & { readonly art: 'disziplin'; readonly kulisse: ProbenKulisse; readonly schwierigkeit: number }
  & (
    | { readonly disziplin: 'rennen'; readonly strecke: Strecke; readonly fahrwerte: Fahrwerte; readonly bezug: Bezugszeiten }
    | {
      readonly disziplin: 'zielschiessen'; readonly aufgabe: Zielschiessaufgabe; readonly bezug: Bezugspunkte;
      /** Seed des Schießstands (Wackeln der Hand); das Minispiel muss ihn nehmen, damit der Bezug passt. */
      readonly seed: number;
      /** Woran sich die Probe misst: Punkte (Schwelle) oder alle Ziele (Schwelle = Zahl der Ziele, ADR 0045). */
      readonly mass: ProbenMass;
    }
    | {
      readonly disziplin: 'kampf'; readonly aufgabe: Kampfaufgabe;
      readonly seed: number;
    }
  )
  & {
    /** Höchste Rennzeit, mindeste Punkte bzw. (Mass `ziele`) die Zahl der Ziele, die fallen müssen. */
    readonly schwelle: number;
    readonly einschaetzung: ProbenEinschaetzung;
  };

/** Aufgabe „Karte lesen“: die Karte ohne Schatz, dazu je Hinweis (`nummer`) seine Quelle in Worten. */
export type KartenProbe = ProbeBasis & {
  readonly art: 'karte';
  readonly schatzsuche: SchatzsucheId;
  readonly karte: KartenAufgabe;
  /** Quelle je Hinweis der Schatzsuche (Name des Gegenstands bzw. „Gerücht“), auch für noch unbekannte. */
  readonly quellen: readonly string[];
};

export type ProbeAufgabe = DisziplinProbe | KartenProbe;

/** Eine Probe, die ein Ergebnis hat. */
type BeendeteProbe = Exclude<ProbenAusfuehrung, 'aufgegeben'>;

/** Ergebnis einer Probe (im `AusflugErgebnis`): in einer Disziplin mit Ergebnis und Schwelle, beim Karte lesen mit der Stelle. */
export type ProbenErgebnis = {
  readonly name: string;
  /** Abgewählt: Der Drache hat es allein versucht. */
  readonly allein: boolean;
  readonly gelungen: boolean;
} & (
  | {
    readonly art: 'disziplin'; readonly disziplin: ProbenDisziplin; readonly ergebnis: number; readonly schwelle: number;
    /** Woran gemessen: am Ergebnis der Disziplin oder (Zielschießen, ADR 0045) an den gefallenen Zielen; `ergebnis`
     *  ist dann ihre Zahl und `schwelle` die Zahl der Ziele. */
    readonly mass: ProbenMass;
    readonly kulisse: ProbenKulisse;
    /** Eigene Lebenspunkte am Ende einer K.-o.-Kampfprobe (für Blessurprüfung, ADR 0037). */
    readonly eigenLp?: { readonly eigen: number; readonly max: number };
  }
  | { readonly art: 'karte'; readonly gegraben: Lage }
  /**
   * Begonnen und abgebrochen: misslungen, ohne Ergebnis. Einen K.-o.-Kampf führt der Drache allein zu Ende (wie im
   * Kampfturnier, ADR 0046); `eigenLp` zählt für die Blessur, sonst wäre Aufgeben kurz vor dem K. o. die beste Wahl.
   */
  | { readonly art: 'aufgegeben'; readonly eigenLp?: { readonly eigen: number; readonly max: number } }
);

// ---------------------------------------------------------------- Laufender Ausflug

interface ProbenLage {
  readonly szene: AusflugSzeneDef;
  readonly probe: AusflugProbeDef;
  readonly drache: Drache;
  readonly versuch: number;
}

/** Probe der Wahl im laufenden Ausflug, oder `null` (kein Ausflug, keine Probe). */
function probenLage(stand: Spielstand, wahl: number): ProbenLage | null {
  const a = stand.zuwendung.ausflug;
  if (!a) return null;
  const szene = AUSFLUG_SZENEN.find((x) => x.id === a.szene);
  const drache = stand.drachen[a.drachenId];
  const probe = szene ? wahlAn(szene, wahl)?.probe : undefined;
  if (!szene || !drache || !probe) return null;
  return { szene, probe, drache, versuch: stand.ausfluege.erlebt[szene.id]?.anzahl ?? 0 };
}

/**
 * Die Aufgabe der Probe zur Wahl im laufenden Ausflug (reine Abfrage), oder `null`, wenn die Wahl keine Probe
 * verlangt. Fest je Spiel, Szene und Versuch: Nach dem Laden kommt dieselbe Aufgabe.
 */
export function ausflugsProbe(stand: Spielstand, wahl: number): ProbeAufgabe | null {
  const lage = probenLage(stand, wahl);
  if (!lage) return null;
  const p = lage.probe;
  switch (p.art) {
    case 'disziplin': return disziplinProbe(stand, lage, p);
    case 'karte': return kartenProbe(stand, lage);
    default: return p satisfies never;
  }
}

/**
 * Wertet die Probe der Wahl aus (für `waehleImAusflug`). Wirft `Spielfehler`, wenn die Ausführung nicht zur Probe passt
 * oder nicht stimmen kann (Rennzeit, Punkte, Grabungsstelle).
 */
export function werteProbeAus(stand: Spielstand, wahl: number, ausfuehrung: ProbenAusfuehrung): ProbenErgebnis {
  const aufgabe = ausflugsProbe(stand, wahl);
  if (!aufgabe) throw new Spielfehler('keineProbe', ABENTEUER_TEXTE.probeFehlt);
  if (ausfuehrung === 'aufgegeben') {
    const eigenLp = aufgabe.art === 'disziplin' && aufgabe.disziplin === 'kampf' ? restLp(aufgabe, kampfAllein(aufgabe)) : undefined;
    return { art: 'aufgegeben', name: aufgabe.name, allein: false, gelungen: false, ...(eigenLp ? { eigenLp } : {}) };
  }
  switch (aufgabe.art) {
    case 'disziplin': return werteDisziplinAus(aufgabe, ausfuehrung);
    case 'karte': return werteKarteAus(stand, aufgabe, ausfuehrung);
    default: return aufgabe satisfies never;
  }
}

// ---------------------------------------------------------------- Proben in Disziplinen

/** Schwierigkeit nach früheren Versuchen: gedeckelt leichter bis `PROBE.maxErleichterung`, nie unter `PROBE.mindestSchwierigkeit` (bei `erlaubt = false` ohne Nachlass). */
export function probenSchwierigkeit(schwierigkeit: number, versuch: number, erlaubt = true): number {
  const nachlass = erlaubt ? Math.min(PROBE.maxErleichterung, PROBE.erleichterungJeVersuch * Math.max(0, versuch)) : 0;
  return Math.max(PROBE.mindestSchwierigkeit, schwierigkeit - nachlass);
}

/** Veranstaltung ohne Wettbewerb, auf der die Probe rechnet (für Basiswert, Wind und Ziele). */
function probenVeranstaltung(stand: Spielstand, kennung: string, def: ProbenAufgabeDef): Veranstaltung {
  const basis = {
    woche: stand.woche, name: 'Probe', liga: 'dorf' as const, modus: 'feld' as const, startgebuehr: 0, preisgeld: [], rufMindestens: 0,
    festtag: kennung, meisterschaft: false,
  };
  switch (def.disziplin) {
    case 'rennen':
      return { ...basis, id: `${kennung}-rennen`, disziplin: 'rennen', strecke: def.strecke, rennklasse: def.rennklasse };
    case 'zielschiessen': return { ...basis, id: `${kennung}-zielschiessen`, disziplin: 'zielschiessen', zielbahn: def.zielbahn };
    case 'kampf': return { ...basis, id: `${kennung}-kampf`, disziplin: 'kampf' };
    default: return def satisfies never;
  }
}

/**
 * Warum dieser Drache die Probe nicht antreten kann, sonst `null`: Eine Probe im Flug geht nur mit einem Drachen, der
 * fliegt (Q1, Auftraggeber 2026-12-08). Die Szene zeigt die Wahl dann gesperrt mit diesem Grund (`szeneAnzeige`).
 */
export function probenSperre(d: Drache, p: AusflugProbeDef): string | null {
  switch (p.art) {
    case 'karte': return null;
    case 'disziplin': {
      const a = PROBEN_KULISSEN[p.kulisse].aufgabe;
      switch (a.disziplin) {
        case 'rennen': return RENNKLASSEN[a.rennklasse].flugfaehig && !kannFliegen(phaenotypVon(d).aussehen) ? fuelleText(ABENTEUER_TEXTE.fliegtNicht, d) : null;
        case 'zielschiessen': case 'kampf': return null;
        default: return a satisfies never;
      }
    }
    default: return p satisfies never;
  }
}

/**
 * Die ersten Sekunden einer Strecke: wie `erzeugeStrecke`, der letzte Wegpunkt anderthalb Sekunden vor dem Ziel; ohne
 * Schrittmacher (`PROBE.schrittmacher`), auch für die Bezugsläufe und damit für die Schwelle. **Ohne Tore** (P1,
 * Auftraggeber 2026-12-07, Muster des Bodenrennens nach ADR 0044): Auch im Flug zählt nur das Durchkommen in der Zeit;
 * die Ideallinie (Wegpunkte) bleibt für Thermik und Bezugsläufe.
 */
export function kurzeStrecke(seed: number, def: Extract<ProbenAufgabeDef, { disziplin: 'rennen' }>, rennklasse: Rennklasse): Strecke {
  const voll = erzeugeStrecke(seed, def.strecke, PROBE.schrittmacher, rennklasse, def.hilfen);
  const v = RENNLAUF.bezugsTempo;
  const laenge = Math.min(voll.laenge, v * def.dauer);
  const vorZiel = <T extends { x: number }>(xs: readonly T[]): T[] => xs.filter((t) => t.x < laenge - v * 1.5);
  return {
    ...voll, laenge, tore: [], linie: vorZiel(voll.linie), brocken: voll.brocken.filter((b) => b.x < laenge),
    geroell: voll.geroell.filter((f) => f.x1 < laenge), platten: voll.platten.filter((f) => f.x1 < laenge), thermiken: voll.thermiken.filter((t) => t.x1 < laenge),
  };
}

/** Einschätzung aus dem Lauf allein und der Schwelle (Abstand als Anteil der Schwelle). */
function einschaetzung(disziplin: ProbenDisziplin, allein: number, schwelle: number): ProbenEinschaetzung {
  if (besserAls(disziplin, schwelle, allein)) return 'schwer';
  const abstand = Math.abs(allein - schwelle) / Math.max(1, Math.abs(schwelle));
  return abstand >= PROBE.leichtAb ? 'leicht' : 'machbar';
}

/** Mindest-Ring einer Probe „alle Ziele“ bei dieser Schwierigkeit (`PROBE.ring`, ADR 0045). */
export function mindestRingDerProbe(schwierigkeit: number, zuschlag: number): number {
  const r = PROBE.ring;
  return Math.min(r.max, Math.max(r.min, Math.round(r.ring + (schwierigkeit - r.bei) / r.schwierigkeitJeRing) + zuschlag));
}

/**
 * Eine Probe „alle Ziele“ mit einem simulierten Schützen der Führungsgüte `fuehrung` auf derselben Aufgabe (fest je
 * Seed): wie viele Ziele fallen und wie viele Schüsse übrig bleiben. Allein schießt er mit `ASSISTENZ_P`
 * (`alleinGefallen`); der simulierte Spieler mit seiner Führungsgüte.
 */
export function zieleBeiFuehrung(
  aufgabe: Zielschiessaufgabe, seed: number, fuehrung: number,
): { readonly gefallen: number; readonly uebrig: number } {
  const s = erzeugeStand(aufgabe, seed);
  const z = simuliere(s, erzeugeGegnerSchuetze(fuehrung, s, seed ^ 0x51));
  return { gefallen: gefalleneZiele(s, z), uebrig: uebrigeSchuesse(s, z) };
}

function alleinGefallen(aufgabe: Zielschiessaufgabe, seed: number): { readonly gefallen: number; readonly uebrig: number } {
  return zieleBeiFuehrung(aufgabe, seed, ASSISTENZ_P);
}

/** Gegnerische Führungsgüte in Kampfproben außer der Gruft (Steinkreis). */
const PROBEN_GEGNER_FUEHRUNG = 0.45;

function disziplinProbe(stand: Spielstand, lage: ProbenLage, p: Extract<AusflugProbeDef, { art: 'disziplin' }>): DisziplinProbe {
  const { drache: d, szene, versuch } = lage;
  const kulisse = p.kulisse;
  // Grauschwinge (Gruft): Werte und Führung aus der Tabelle je gelöstem Bannstück; sonst die Schwierigkeit der Wahl.
  const gegner: GrauschwingeStaerke = p.kulisse === 'gruft'
    ? grauschwingeStaerke(stand, d)
    : { schwierigkeit: p.schwierigkeit, fuehrung: PROBEN_GEGNER_FUEHRUNG };
  const kulisseDef = PROBEN_KULISSEN[kulisse];
  const def: ProbenAufgabeDef = kulisseDef.aufgabe;
  const kennung = `probe-${szene.id}-${versuch}`;
  const seed = aufgabenSeed(stand.zufall.seed, kennung);
  const v = probenVeranstaltung(stand, kennung, def);
  const basis = basiswert(d, v, stand.woche);
  const o = verschiebung(korridorEinfluesse(stand, d, v));
  const schwierigkeit = probenSchwierigkeit(gegner.schwierigkeit, versuch, kulisseDef.versuchsErleichterung);
  const gemeinsam = { art: 'disziplin' as const, name: kulisseDef.name, versuch, kulisse, schwierigkeit };
  switch (def.disziplin) {
    case 'rennen': {
      const rennklasse = v.rennklasse!;
      const strecke = kurzeStrecke(seed, def, rennklasse);
      const fw = startFahrwerte(basis, v, o);
      const bezug = bezugszeiten(strecke, fw);
      const ref: Rennwerte = {
        geschwindigkeit: schwierigkeit, wendigkeit: schwierigkeit, ausdauer: schwierigkeit, staerke: schwierigkeit, panzerung: schwierigkeit,
        masse: RENNKLASSEN[rennklasse].masseSchwelle,
      };
      const refBezug = bezugszeiten(strecke, fahrwerte(ref, rennwert(ref, def.strecke, rennklasse), rennklasse));
      const schwelle = ergebnisBeiP('rennen', alsLeistung('rennen', refBezug), P_SAUBER + def.schwellenZuschlag);
      const allein = ergebnisBeiP('rennen', alsLeistung('rennen', bezug), ASSISTENZ_P);
      return { ...gemeinsam, disziplin: 'rennen', strecke, fahrwerte: fw, bezug, schwelle, einschaetzung: einschaetzung('rennen', allein, schwelle) };
    }
    case 'zielschiessen': {
      const w = def.wertung;
      const zusatz = ((): Pick<Zielschiessaufgabe, 'schuesse' | 'mindestRing'> => {
        switch (w.mass) {
          case 'ergebnis': return {};
          case 'ziele': return { schuesse: w.schuesse, mindestRing: mindestRingDerProbe(schwierigkeit, w.ringZuschlag) };
          default: return w satisfies never;
        }
      })();
      const voll = {
        bahn: def.zielbahn, aufstellung: 'stehend' as const, ziele: zieleAufstellen(zielscheiben(seed, v).slice(0, def.ziele), def.stellung),
        wind: def.windstill ? WINDSTILL : zielwind(seed, v), ...zusatz,
      };
      const aufgabe: Zielschiessaufgabe = { ...voll, fuehrung: zielfuehrung(startZielwerte(basis, d, stand.woche, o), basis.handhabung) };
      const standSeed = aufgabenSeed(stand.zufall.seed, `${kennung}-schuetze`);
      const bezug = schiessbezug(aufgabe, standSeed);
      const ref: Zielwerte = {
        praezision: schwierigkeit, odemReichweite: schwierigkeit, odemKraft: schwierigkeit, wendigkeit: schwierigkeit, ausdauer: schwierigkeit,
        gelassenheit: schwierigkeit,
      };
      switch (w.mass) {
        case 'ergebnis': {
          const refBezug = schiessbezug({ ...voll, fuehrung: zielfuehrung(ref) }, standSeed);
          const schwelle = ergebnisBeiP('zielschiessen', alsLeistung('zielschiessen', refBezug), P_SAUBER + w.schwellenZuschlag);
          const allein = ergebnisBeiP('zielschiessen', alsLeistung('zielschiessen', bezug), ASSISTENZ_P);
          return {
            ...gemeinsam, disziplin: 'zielschiessen', mass: w.mass, aufgabe, bezug, seed: standSeed, schwelle,
            einschaetzung: einschaetzung('zielschiessen', allein, schwelle),
          };
        }
        case 'ziele': {
          const allein = alleinGefallen(aufgabe, standSeed);
          return {
            ...gemeinsam, disziplin: 'zielschiessen', mass: w.mass, aufgabe, bezug, seed: standSeed, schwelle: aufgabe.ziele.length,
            einschaetzung: allein.gefallen < aufgabe.ziele.length ? 'schwer' : allein.uebrig > 0 ? 'leicht' : 'machbar',
          };
        }
        default: return w satisfies never;
      }
    }
    case 'kampf': {
      const kampfSeed = aufgabenSeed(stand.zufall.seed, `${kennung}-kampf`);
      const eigen = kaempfer(kampfwerte(kampfattributeVon(d, stand.woche)), basis.handhabung);
      const gegnerAttr = {
        staerke: schwierigkeit, masse: schwierigkeit, panzerung: schwierigkeit, wendigkeit: schwierigkeit,
        geschwindigkeit: schwierigkeit, odemKraft: schwierigkeit, odemReichweite: schwierigkeit,
        ausdauer: schwierigkeit, konstitution: schwierigkeit, mut: schwierigkeit, aggression: 55,
      };
      const gegnerBasis = kaempfer(kampfwerte(gegnerAttr), { vorstossKosten: 0, odemKosten: 0, ausweichenKosten: 0, ruhigesAuge: 0 });
      const aufgabe: Kampfaufgabe = {
        art: def.art,
        seed: kampfSeed,
        eigen,
        gegner: {
          ...gegnerBasis,
          neigung: kulisse === 'gruft'
            ? { gewichte: { vorstoss: 1.1, abwehr: 1.3, ausweichen: 0.8, odem: 1.2 }, finte: 0.28, verrat: 0.30 }
            : { gewichte: { vorstoss: 1.2, abwehr: 0.9, ausweichen: 1.3, odem: 0.8 }, finte: 0.22, verrat: 0.35 },
          fuehrung: gegner.fuehrung,
        },
      };
      const schwelle = KAMPF_PUNKTE.sieg;
      const alleinVerlauf = spieleKampf(aufgabe, erzeugePilot(ASSISTENZ_P, kampfSeed ^ 0x51));
      const allein = alleinVerlauf.ergebnis?.wertung.eigen ?? 0;
      return {
        ...gemeinsam, disziplin: 'kampf', aufgabe, seed: kampfSeed, schwelle,
        einschaetzung: einschaetzung('kampf', allein, schwelle),
      };
    }
    default: return def satisfies never;
  }
}

type KampfProbe = Extract<DisziplinProbe, { disziplin: 'kampf' }>;

/** Der Drache kämpft allein (abgewählt oder nach dem Aufgeben). */
function kampfAllein(p: KampfProbe): ReturnType<typeof spieleKampf> {
  return spieleKampf(p.aufgabe, erzeugePilot(ASSISTENZ_P, p.seed ^ 0x51));
}

/** Eigene Lebenspunkte am Ende eines K.-o.-Kampfs (für die Blessur, ADR 0037), sonst `undefined`. */
function restLp(p: KampfProbe, ende: ReturnType<typeof spieleKampf>): { readonly eigen: number; readonly max: number } | undefined {
  return p.aufgabe.art === 'ko' ? { eigen: ende.eigen.lp, max: p.aufgabe.eigen.werte.lp } : undefined;
}

function werteDisziplinAus(p: DisziplinProbe, ausfuehrung: BeendeteProbe): ProbenErgebnis {
  const allein = ausfuehrung === 'allein';
  if (typeof ausfuehrung === 'object' && 'grabung' in ausfuehrung) throw new Spielfehler('falscheProbe', ABENTEUER_TEXTE.keineKarte);
  let ergebnis: number;
  let mass: ProbenMass;
  let eigenLp: { readonly eigen: number; readonly max: number } | undefined;
  switch (p.disziplin) {
    case 'rennen':
      mass = 'ergebnis';
      ergebnis = allein ? ergebnisBeiP('rennen', alsLeistung('rennen', p.bezug), ASSISTENZ_P)
        : direktesErgebnis({ disziplin: 'rennen', strecke: p.strecke, fahrwerte: p.fahrwerte, bezug: p.bezug, rennformat: 'zeit' }, ausfuehrung).ergebnis;
      break;
    case 'zielschiessen':
      mass = p.mass;
      ergebnis = zielProbenErgebnis(p, ausfuehrung);
      break;
    case 'kampf': {
      mass = 'ergebnis';
      let zustand;
      if (allein) {
        zustand = kampfAllein(p);
      } else if (typeof ausfuehrung === 'object' && 'zuege' in ausfuehrung) {
        zustand = kampfVerlauf(p.aufgabe, ausfuehrung.zuege);
      } else {
        throw new Spielfehler('falscheProbe', 'Für die Kampfprobe fehlen die Züge.');
      }
      ergebnis = zustand.ergebnis?.wertung.eigen ?? 0;
      eigenLp = restLp(p, zustand);
      break;
    }
    default: return p satisfies never;
  }
  return {
    art: 'disziplin', name: p.name, allein, gelungen: !besserAls(p.disziplin, p.schwelle, ergebnis), disziplin: p.disziplin, ergebnis,
    schwelle: p.schwelle, mass, kulisse: p.kulisse, ...(eigenLp ? { eigenLp } : {}),
  };
}

/** Ergebnis einer Zielschieß-Probe: Punkte (Mass `ergebnis`) bzw. gefallene Ziele (Mass `ziele`); allein simuliert. */
function zielProbenErgebnis(p: Extract<DisziplinProbe, { disziplin: 'zielschiessen' }>, ausfuehrung: BeendeteProbe): number {
  const allein = ausfuehrung === 'allein';
  switch (p.mass) {
    case 'ergebnis':
      if (!allein && 'gefallen' in ausfuehrung) throw new Spielfehler('falscheProbe', ABENTEUER_TEXTE.probeZaehltPunkte);
      return allein ? ergebnisBeiP('zielschiessen', alsLeistung('zielschiessen', p.bezug), ASSISTENZ_P)
        : direktesErgebnis({ disziplin: 'zielschiessen', aufgabe: p.aufgabe, bezug: p.bezug, seed: p.seed, schiessformat: 'einzelbahn' }, ausfuehrung).ergebnis;
    case 'ziele': {
      if (allein) return alleinGefallen(p.aufgabe, p.seed).gefallen;
      if (!('gefallen' in ausfuehrung)) throw new Spielfehler('falscheProbe', ABENTEUER_TEXTE.probeZaehltZiele);
      const n = ausfuehrung.gefallen;
      if (!Number.isInteger(n) || n < 0 || n > p.aufgabe.ziele.length) throw new Spielfehler('falscheProbe', ABENTEUER_TEXTE.probeZaehltZiele);
      return n;
    }
    default: return p.mass satisfies never;
  }
}

// ---------------------------------------------------------------- Karte lesen

const KARTEN = begrenzteMap<string, Schatzkarte>(64);

/** Wie viele Hinweise einer Schatzsuche sicher sind: Ihre Quelle bringt die Kette selbst mit (vorne in der Liste). */
export function sichereHinweise(def: SchatzsucheDef): number {
  const schluessel = (q: HinweisQuelle) => JSON.stringify(quelleAlsVoraussetzung(q));
  const sicher = new Set<string>([schluessel({ art: 'geruecht', geruecht: def.geruecht })]);
  for (const schritt of def.schritte) {
    for (const g of schritt.braucht ?? []) sicher.add(schluessel({ art: 'gegenstand', gegenstand: g }));
    for (const w of schritt.wahl) {
      if (!w.ergebnis.schliesstAb) continue;
      if (w.ergebnis.gegenstand) sicher.add(schluessel({ art: 'gegenstand', gegenstand: w.ergebnis.gegenstand }));
      if (w.ergebnis.geruecht) sicher.add(schluessel({ art: 'geruecht', geruecht: w.ergebnis.geruecht }));
    }
  }
  let n = 0;
  while (n < def.karte.hinweise.length && sicher.has(schluessel(def.karte.hinweise[n]!.quelle))) n++;
  return n;
}

/** Quelle eines Hinweises in Worten: der Name des Gegenstands oder „Gerücht“. */
export function quellenName(q: HinweisQuelle): string {
  switch (q.art) {
    case 'gegenstand': return GEGENSTAENDE[q.gegenstand].name;
    case 'geruecht': return 'Gerücht';
    default: return q satisfies never;
  }
}

/** Die Karte einer Schatzsuche: fest je Spiel (Seed) und Schatzsuche, zwischengespeichert. */
export function schatzkarte(seed: number, id: SchatzsucheId): Schatzkarte {
  return KARTEN.hole(`${seed}|${id}`, () => {
    const def: SchatzsucheDef = SCHATZSUCHEN[id];
    return erzeugeSchatzkarte(
      aufgabenSeed(seed, `karte:${id}`),
      { gelaende: def.karte.gelaende, landmarken: def.karte.landmarken, hinweise: def.karte.hinweise.map((h) => h.art) },
      sichereHinweise(def),
    );
  });
}

function kartenProbe(stand: Spielstand, lage: ProbenLage): KartenProbe {
  const id = SCHATZSUCHE_DER_SZENE.get(lage.szene.id);
  if (!id) throw new Error(`Die Szene ${lage.szene.id} gehört zu keiner Schatzsuche.`);
  const def: SchatzsucheDef = SCHATZSUCHEN[id];
  const karte = schatzkarte(stand.zufall.seed, id);
  const bekannt = def.karte.hinweise.flatMap((h, i) => (voraussetzungErfuellt(quelleAlsVoraussetzung(h.quelle), stand.ausfluege) ? [i] : []));
  const ausschluss = spuernase(phaenotypVon(lage.drache).potenzial.intelligenz) + lage.versuch * KARTE_LESEN.ausschlussJeVersuch;
  return {
    art: 'karte', name: ABENTEUER_TEXTE.karteLesen, versuch: lage.versuch, schatzsuche: id, karte: kartenAufgabe(karte, bekannt, ausschluss),
    quellen: def.karte.hinweise.map((h) => quellenName(h.quelle)),
  };
}

function werteKarteAus(stand: Spielstand, p: KartenProbe, ausfuehrung: BeendeteProbe): ProbenErgebnis {
  let lage: Lage;
  if (ausfuehrung === 'allein') {
    lage = grabeAllein(p.karte, aufgabenSeed(stand.zufall.seed, `karte-allein:${p.schatzsuche}:${p.versuch}`));
  } else if ('grabung' in ausfuehrung) {
    const grund = pruefeGrabung(p.karte, null, ausfuehrung.grabung);
    if (grund) throw new Spielfehler('ungueltigeGrabung', grund);
    lage = ausfuehrung.grabung;
  } else {
    throw new Spielfehler('falscheProbe', ABENTEUER_TEXTE.falscheProbe);
  }
  return {
    art: 'karte', name: p.name, allein: ausfuehrung === 'allein', gelungen: trifft(schatzkarte(stand.zufall.seed, p.schatzsuche), lage),
    gegraben: lage,
  };
}
