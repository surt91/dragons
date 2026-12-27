/**
 * Simulierter Spieler für die Langzeit-Probe und die vorbereiteten Spielstände (ADR 0011–0014).
 *
 * Der Spieler handelt nur an Halten und drückt dann „Weiter“. Er weiß nur, was das Spiel zeigt: Aussehen und
 * Standardvergleich, die Einschätzung der Startaussicht (Zahlen erst mit Messstand), was die Geräte am Ei und im
 * Labor zeigen, das Zuchtnotizbuch, den Deckkatalog (Aussehen, Zertifikate, Gebühr), die Inzucht der
 * Verpaarungsvorschau und den Fortschritt zum Farbschlag. Verdeckte Gene, Potenziale ohne Knochenleuchte und die
 * Zahlen der Gegner kennt er nicht.
 *
 * Zwei Haltungen:
 * - **bindungsorientiert** (`bindung`): gibt Erwachsene ungern ab. Zuwendung für alle, eher Ausflüge; ein Jungtier
 *   bleibt, wenn eine Box frei ist oder der Stall sich ausbauen lässt, sonst geht es an einen Halter; alte Drachen
 *   ziehen auf die Sonnenwiese.
 * - **zuchtorientiert** (`zucht`): gibt bereitwillig an Halter ab. Zuwendung vor allem für die Starter, eher
 *   Techniken; behält ein Jungtier, wenn es sichtbar besser ist als der schwächste Erwachsene, und vermittelt dafür
 *   den schwächsten; kauft die Geräte für die Auswahl am Ei früher und zahlt eher für einen guten Deckrüden.
 *
 * Minispiel: Der selbst geführte Start hat p ≈ `profil.p` ± 0,15 (normalverteilt, begrenzt auf 0–1); im Kampf kämpft
 * damit ein simulierter Pilot dieser Führungsgüte. Mit `ohneKampf` nennt er keinen Drachen im Kampf.
 *
 * Kampfliga (ADR 0033): An jedem Spieltag stellt er in jeder Liga, die sein Ruf öffnet, einen Kämpfer auf (höchste
 * Liga zuerst): den noch nicht genannten Drachen mit der besten Einschätzung gegen den Gegner laut Plan. Ist einer dort
 * Favorit oder Podestkandidat, nennt er ihn vor den Starts im Feld (der Kampf ist ihm dann wichtiger); sonst nimmt er,
 * wer nach den Starts im Feld übrig ist – chancenlos nie, Außenseiter nur in der Dorfliga. Den ersten Ligakampf des
 * Festtags führt er selbst (zusätzlich zum selbst geführten Start im Feld), weitere das Personal.
 *
 * Trainingsplatz (ADR 0022): Der Spieler baut die Anlage der Disziplin, in der die meisten seiner Drachen starten, erst
 * Stufe 1, mit einem Coach dieser Disziplin auch Stufe 2. Dann lässt er den Coach dem besten Starter ohne die
 * Meistertechnik einen Lehrauftrag geben. Übungsläufe spielt er nicht (sie ändern nichts am Stand).
 *
 * Abenteuer (design/systeme/abenteuer.md): Er liest das Abenteuerbuch. Fehlt für den nächsten Schritt einer bekannten
 * Schatzsuche ein Gegenstand, kauft er ihn beim Händler, wenn die Reserve es erlaubt. Für einen Ausflug wählt er zuerst
 * ein Ziel, an dem ein Schritt wartet (mit einem Drachen, der dorthin kann), und dafür geht der Ausflug einer Technik
 * vor; sonst jedes zweite Mal ein Ziel, an dem es noch etwas zu entdecken gibt. In einem Schritt nimmt er die erste Wahl,
 * sonst eine zufällige. Proben in einer Disziplin spielt er wie das Minispiel (p um sein Profil, eigener Zufallsstrom),
 * „Karte lesen“ überlässt er dem Drachen.
 *
 * Werkbank und Expeditionen (Teil 3): Liegt ein Rezept offen oder steht eine Expedition im Buch, kauft er die fehlende
 * Händlerware, baut erst die Werkstatt im Labor und dann die Werkbank (wenn die Reserve es erlaubt), fertigt jedes Rezept,
 * sobald es geht (an der Esse der erste Drache, der sie heizen kann), und schickt, wenn niemand unterwegs ist, einen
 * Drachen auf die nächste bekannte Expedition: am liebsten keinen Stammstarter, mit der besten Einschätzung, bei
 * „schwer“ mit der längsten Dauer. Mit `ohneExpeditionen` lässt er beides (Vergleich: kippt die Abwesenheit die
 * Wettbewerbe?).
 */
import {
  type ArtId, type Aussehen, DISZIPLINEN, type Disziplin, type Drache, type Ei, type Festtag, type GeraetId, type Halt, type Liga, type Schwerpunkt,
  type GebaeudeId, type Spielstand, type Startaussicht, ANLAGE_DER_DISZIPLIN, GERAETE, beginneLehrauftrag, pruefeEntlassen, pruefeLehrauftrag, idealstandardVon, LIGEN, personalKandidaten, geraetPreis, STANDARD_MERKMALE, TECHNIKEN,
  alterInWochen, angebotsInfo, laborSperre, artBezeichnung, ausbauPreis, ausflugsziele, aussehenVon, baueAus, behalteJungtier,
  beginneAusflug, bekannteGenotypen, benenneDrache, bereiteStartVor, besondereTage, bestaetigeZuwendung,
  bruteAus, deckkatalog, eiAussehen, eiInfo, eigeneDrachen, entlassePersonal, erzeugeZufall, farbschlagFortschritt,
  FEST_ARTEN, FEST_STUFE, FEST_STUFEN, festRuf, festkosten, festtagDerWoche, moeglicheGaeste, pruefeEigenesFest, richteFestAus, freieBoxen, freieKinderstubenPlaetze, freieNester, freieZuchtbuchPlaetze, gebaeudeStufe, gibEiAb, hauptart,
  istZuchtreif, kalender, kapazitaet, kaufeDrache, kaufeGeraet, kinderstubenTiere, lebensphase, meldeFarbschlagAn,
  nennungen, pruefeAusbau, pruefeAusflug, pruefeBehalten, pruefeEintragung, pruefeFarbschlag,
  istEhrengastBei, pruefeKauf, pruefeName, pruefeRuhestand, pruefeSchwerpunktZiel, pruefeStart,
  pruefeTechnik, pruefeVerpaarung, pruefeVermittlung, ruhestaendler, schickeInRuhestand, stallDrachen, standardvergleich,
  startaussicht, stellePersonalEin, trageAusZuchtbuch, trageInZuchtbuchEin, uebeTechnik, vergleicheAussehen,
  verkaufeDrache, vermittleDrache, verpaareDrachen, verpaarungsvorschau, waehleImAusflug, waehleTraining, pruefeTrainingswahl, weisePlanZu, weiter, werteStartAus,
  zuchtbuch, zuchtnotizbuch, haltInfo, neuesSpiel, type NeuesSpielOptionen, type WeiterErgebnis, type SpielArt, erzeugeGruender, rassestandard,
  AUSFLUG_SZENEN, type AusflugSzene, type GeruechtId, type WahlIndex, wahlAn, abenteuerbuch, abenteuerbuchSeite, alsLeistung, ausflugsProbe, ergebnisBeiP, gegenstandsAngebot, geheGeruechtNach, geruechtSpuren, kaufeGegenstand,
  type ProbenAusfuehrung, type ProbenErgebnis, type ProbenEinschaetzung, zieleBeiFuehrung, werkbank, pruefeFertigen, fertige, expeditionen, expeditionsPlanung, brecheAuf,
  type AussehensWunsch, ausdruecken, trifftAussehen, besuchInfo, zeigeBesuch, schonungsGrund, wertetAlsLiga, type Ligaausgang,
} from '../src/index.ts';

export type Haltung = 'bindung' | 'zucht';

export interface Spielerprofil {
  readonly haltung: Haltung;
  /**
   * Art des Gestüts (Standard: Funkendrache, die Art der Gründer). Eine andere Art bekommt das Gestüt als Gründerpaar
   * und Start-Ei (Probe „Lindwurm-Gestüt“); der Spieler züchtet und kauft dann diese Art.
   */
  readonly zielart?: SpielArt;
  /** Mittleres p im Minispiel des selbst geführten Starts. */
  readonly p: number;
  /** Ohne Coach (Vergleich: trägt sich ein Coach?). */
  readonly ohneCoach?: boolean;
  /** Ohne Trainingsplatz: keine Anlagen, keine Lehraufträge (Vergleich vor und nach ADR 0022). */
  readonly ohneTrainingsplatz?: boolean;
  /** Ohne Werkbank und Expeditionen (Vergleich: Abwesenheit und Wettbewerbe). */
  readonly ohneExpeditionen?: boolean;
  /** Ohne Kampf: nennt keinen Drachen im Kampf (Vergleich mit dem Stand vor dem Kampf). */
  readonly ohneKampf?: boolean;
  /** Lädt jedes Jahr zum eigenen Hoffest, sobald es geht (ADR 0049); sonst nie. */
  readonly hoffest?: boolean;
  /** Zeigt jedem Besuch den ersten passenden Drachen (ADR 0054); sonst lässt er die Frist verstreichen. */
  readonly besuche?: boolean;
  /**
   * Züchtet gezielt auf ein Aussehen statt auf den Standard (Szenarien, ADR 0056): die Merkmale und das Gen, an dem jedes
   * hängt. Der Spieler nutzt nur, was er sieht, was das Zuchtnotizbuch weiß, und den Stammbaum. Alle Merkmale sind
   * verdeckt vererbt.
   */
  readonly zuchtziel?: { readonly art: SpielArt; readonly merkmale: readonly { readonly wunsch: AussehensWunsch; readonly locus: string; readonly allel: string }[] };
  /** Gründung statt des klassischen Starts (Probe des Spielstarts, `gruenderpaare.ts`): Optionen für `neuesSpiel` je Seed. */
  readonly gruendung?: (seed: number) => NeuesSpielOptionen;
}

/** Was der Spieler an einem Halt getan hat (für die Messung). */
export type HandlungsArt =
  | 'name' | 'plan' | 'training' | 'tag' | 'start' | 'verpaarung' | 'brut' | 'eiAbgabe' | 'kinderstube' | 'zuchtbuch'
  | 'farbschlag' | 'kauf' | 'ausbau' | 'personal' | 'ruhestand' | 'vermittlung' | 'verkauf' | 'drachenkauf' | 'ausruestung'
  | 'werkbank' | 'expedition' | 'schonung' | 'hoffest' | 'besuch';

export interface StartProtokoll {
  readonly liga: Liga;
  readonly disziplin: Disziplin;
  /** Platz im Feld; fehlt beim Ligakampf (dafür `ausgang`). */
  readonly platz?: number;
  /** Nur beim Ligakampf: Sieg, Unentschieden oder Niederlage. */
  readonly ausgang?: Ligaausgang;
  readonly teilnehmer: number;
  readonly selbst: boolean;
  readonly einschaetzung: string;
  /** Ausgezahltes Preisgeld (ohne angeschriebenes Nenngeld). */
  readonly preisgeld: number;
  /** Bezahlte Startgebühr (angeschriebenes Nenngeld zählt beim Preisgeld). */
  readonly gebuehr: number;
  /** Ruf aus der Platzierung. */
  readonly ruf: number;
  readonly drachenId: string;
  /** Nur im Kampf: Der Drache hat sich eine Blessur geholt. */
  readonly blessur?: true;
}

export interface Handlung {
  readonly art: HandlungsArt;
  readonly woche: number;
  /** Gold: Erlös (positiv) oder Ausgabe (negativ), soweit bekannt. */
  readonly gold?: number;
  readonly text?: string;
  readonly start?: StartProtokoll;
  readonly tag?: 'technik' | 'ausflug';
  /** Ausflug: Ausgang einer Probe und ob ein Schatz gehoben wurde. */
  readonly probe?: { readonly art: ProbenErgebnis['art']; readonly gelungen: boolean };
  readonly schatz?: boolean;
  readonly entscheidung?: 'behalten' | 'vermittelt' | 'verkauft';
  /** Verpaarung: Partner (eigen, Rückdeckung, Deckrüde) und Zahl der Eier. */
  readonly partner?: 'eigen' | 'rueckdeckung' | 'deckrued';
  readonly eier?: number;
  readonly drachenId?: string;
}

type Tue = (art: HandlungsArt, weiteres?: Omit<Handlung, 'art' | 'woche'>) => void;
type Notizbuch = ReturnType<typeof zuchtnotizbuch>;

const LIGA_RANG: Readonly<Record<Liga, number>> = { dorf: 0, regional: 1, koeniglich: 2 };
/** Futterplan je trainierter Disziplin (Startpläne, ADR 0039: das Training steht am Drachen). */
const KOST = { rennen: 'plan-kraft', schau: 'plan-kraft', zielschiessen: 'plan-feuer', kampf: 'plan-kraft' } as const satisfies Record<Disziplin, string>;
const EINSCHAETZUNG_RANG: Readonly<Record<string, number>> = { favorit: 3, podium: 2, aussenseiter: 1, chancenlos: 0 };
const EINSCHAETZUNG_RANG_EXPEDITION = { leicht: 2, machbar: 1, schwer: 0 } as const satisfies Readonly<Record<ProbenEinschaetzung, number>>;
/** Ist das Ideal-Allel eines Zuchtziels rezessiv (nur reinerbig sichtbar)? Träger erkennt man nur im Labor oder Notizbuch. */
function rezessiv(art: ArtId, locus: string): boolean {
  return rassestandard(art).merkmale.some((m) => m.erbgang === 'rezessiv' && STANDARD_MERKMALE[m.merkmal].locus === locus);
}

/** Rufnamen, wie sie ein Mensch vergibt (der Reihe nach, versetzt je Seed). */
const RUFNAMEN = [
  'Funkel', 'Ambra', 'Glimmer', 'Zunder', 'Bernstein', 'Flocke', 'Kiesel', 'Rubin', 'Schnuppe', 'Ember', 'Distel', 'Honig',
  'Lunte', 'Mira', 'Pfeffer', 'Quitte', 'Rauchfuß', 'Safran', 'Tinka', 'Ulme', 'Wirbel', 'Zimt', 'Asche', 'Bodo', 'Candela',
  'Dörte', 'Elster', 'Fiete', 'Graupel', 'Hagebutte', 'Ilse', 'Jasper', 'Kohle', 'Lotte', 'Mohn', 'Nelke', 'Ocker', 'Pünktchen',
  'Rosmarin', 'Sternchen', 'Topas', 'Vesper', 'Wacholder', 'Xaver', 'Ysop', 'Zinnober', 'Brösel', 'Docht', 'Flämmchen',
  'Glut', 'Holunder', 'Irmel', 'Knister', 'Lavendel', 'Murmel', 'Nugat', 'Opal', 'Pips', 'Quendel', 'Reisig', 'Sprotte',
  'Tannin', 'Uschi', 'Walnuss', 'Zottel', 'Bärbel', 'Fenchel', 'Kandis', 'Melisse', 'Schlehe',
];

// ---------------------------------------------------------------- Was der Spieler sieht

/** Sichtbare Treffer je Standardmerkmal (mit Locus des Zuchtziels) für ein Aussehen. */
function trefferJeMerkmal(aussehen: Aussehen, art: ArtId): { gewicht: number; treffer: number; locus: string | null }[] {
  const ideal = idealstandardVon(art)?.ideal ?? {};
  return vergleicheAussehen(aussehen, art).merkmale.map((m) => {
    const locus = STANDARD_MERKMALE[m.merkmal].locus ?? null;
    return { gewicht: m.gewicht, treffer: m.treffer, locus: m.zuchtziel && locus !== null && ideal[locus] !== undefined ? locus : null };
  });
}

/** Bekannte Kopien des Ideal-Allels je Zuchtziel-Locus (Geräte, Befund, Zertifikate, Notizbuch); `null` = unbekannt. */
function bekannteIdealKopien(s: Spielstand, id: string, art: ArtId, notizbuch: Notizbuch): Record<string, number | null> {
  const ideal = idealstandardVon(art)?.ideal ?? {};
  const gene = s.drachen[id] ? bekannteGenotypen(s, id, notizbuch) : {};
  const ergebnis: Record<string, number | null> = {};
  for (const [locus, allel] of Object.entries(ideal)) {
    const g = gene[locus];
    ergebnis[locus] = g && g.sicherheit === 1 ? g.allele.filter((a) => a === allel).length : null;
  }
  return ergebnis;
}

/** Zertifikate eines Deckrüden als bekannte Kopien des Ideal-Allels (reinerbig = 2, anderes Allel = 0). */
function zertifikatKopien(zertifikate: Drache['zertifikate'], art: ArtId): Record<string, number | null> {
  const ideal = idealstandardVon(art)?.ideal ?? {};
  const ergebnis: Record<string, number | null> = {};
  for (const z of zertifikate) if (z.typ === 'reinerbig' && ideal[z.locus] !== undefined) ergebnis[z.locus] = z.allel === ideal[z.locus] ? 2 : 0;
  return ergebnis;
}

/** Wert eines Merkmals mit bekannten Trägern: Bei rezessiven Zuchtzielen zählt eine bekannte Kopie 0,4. */
function merkmalWert(art: ArtId, t: number, locus: string | null, kopien: Record<string, number | null>): number {
  const k = locus ? kopien[locus] : null;
  return locus && rezessiv(art, locus) && k !== null && k !== undefined ? Math.max(t, 0.4 * k) : t;
}

/** Zuchtwert aus dem Sichtbaren (0–100): Standardtreue, dazu bekannte Träger rezessiver Zuchtziele. */
function sichtbarerZuchtwert(aussehen: Aussehen, art: ArtId, kopien: Record<string, number | null>): number {
  let summe = 0;
  let gewichte = 0;
  for (const m of trefferJeMerkmal(aussehen, art)) {
    gewichte += m.gewicht;
    summe += m.gewicht * merkmalWert(art, m.treffer, m.locus, kopien);
  }
  return gewichte > 0 ? (100 * summe) / gewichte : 0;
}

interface Farbziel { readonly art: ArtId; readonly locus: string; readonly allel: string; readonly auspraegung: string }

/** Kopien des Farbschlag-Allels nach Wissen des Spielers (Albino sieht man auch ohne Labor), `null` = unbekannt. */
function zielKopien(s: Spielstand, id: string, aussehen: Aussehen, ziel: Farbziel | null, notizbuch: Notizbuch): number | null {
  if (!ziel) return null;
  if (ziel.locus === 'ALB' && aussehen.farbe.s < 0.15) return 2;
  if (!s.drachen[id]) return null;
  const g = bekannteGenotypen(s, id, notizbuch)[ziel.locus];
  return g && g.sicherheit === 1 ? g.allele.filter((a) => a === ziel.allel).length : null;
}

// ---------------------------------------------------------------- Spieler

export interface Spieler {
  readonly profil: Spielerprofil;
  /** Handelt an einem Halt (alles, was gerade ansteht) und liefert, was er getan hat. */
  zug(stand: Spielstand, halte: readonly Halt[]): { stand: Spielstand; handlungen: Handlung[] };
}

export function erzeugeSpieler(profil: Spielerprofil, seed: number): Spieler {
  const zufall = erzeugeZufall(seed * 7919 + (profil.haltung === 'zucht' ? 17 : 1) + Math.round(profil.p * 1000));
  /** Eigene Ströme für Proben und Neugier, damit die übrigen Entscheidungen dieselben bleiben. */
  const probenZufall = erzeugeZufall(seed * 7919 + 4242 + Math.round(profil.p * 1000));
  const neugierZufall = erzeugeZufall(seed * 7919 + 4343 + Math.round(profil.p * 1000));
  const zucht = profil.haltung === 'zucht';
  const zielart: SpielArt = profil.zielart ?? 'funkendrache';
  /** Disziplin je Drache (aus den Einschätzungen an den Festtagen). */
  const disziplin = new Map<string, Disziplin>();
  /** Schon gesehene Halter-Tiere (Schlupfbriefe, Vermittlungen). */
  const gesehen = new Set<string>();
  /** Starts des Personals je Disziplin (für die Einstellung eines Coaches). */
  const personalStarts: { woche: number; disziplin: Disziplin }[] = [];
  let letzterDrachenkauf = -999;
  let tagRunde = 0;
  let namenZaehler = (seed * 13) % RUFNAMEN.length;

  /** Was nach einem Kauf mindestens in der Truhe bleiben soll. */
  const reserve = (s: Spielstand) => 250 + 60 * eigeneDrachen(s).length + (s.woche < 24 ? 0 : 150);

  function zug(stand: Spielstand, halte: readonly Halt[]): { stand: Spielstand; handlungen: Handlung[] } {
    let s = stand;
    const h: Handlung[] = [];
    const tue: Tue = (art, weiteres = {}) => h.push({ art, woche: s.woche, ...weiteres });
    const neuPlanen = s.zuwendung.bestaetigt === null || s.zuwendung.frei.length > 0
      || halte.some((x) => ['jahreszeit', 'schlupf', 'abschied', 'kinderstube'].includes(x.art));

    // 1. Namen geben.
    for (const d of eigeneDrachen(s).filter((x) => !x.benannt)) {
      const name = neuerName(s, d.id);
      if (name) {
        s = benenneDrache(s, d.id, name);
        tue('name', { drachenId: d.id });
      }
    }

    // 2. Kinderstube, Ruhestand.
    s = kinderstube(s, tue);
    if (profil.zuchtziel) s = aussortieren(s, tue);
    s = ruhestand(s, tue);

    // 3. Training: Halbstarke, Erwachsene und Alte trainieren ihre Disziplin, Pause, wenn sie erschöpft wirken.
    for (const d of stallDrachen(s)) {
      const phase = lebensphase(d, s.woche);
      if (phase !== 'adult' && phase !== 'halbstarker' && phase !== 'alt') continue;
      const x = disziplin.get(d.id) ?? 'schau';
      // Training erst mit der Anlage der Disziplin (ADR 0039)
      const wahl = d.erschoepfung >= 0.6 || pruefeTrainingswahl(s, d.id, x) !== null ? 'keins' : x;
      const plan = d.erschoepfung >= 0.6 ? null : KOST[x];
      if (d.planId !== plan) s = weisePlanZu(s, plan, [d.id]);
      if (d.training !== wahl) {
        s = waehleTraining(s, d.id, wahl);
        tue('training', { drachenId: d.id });
      }
    }

    // 4. Zucht: Verpaarung, Eier, Zuchtbuch, Farbschlag.
    const notizbuch = zuchtnotizbuch(s);
    const ziel = farbziel(s);
    s = verpaarung(s, tue, notizbuch, ziel);
    s = eier(s, tue, ziel);
    s = zuchtbuchPflegen(s, tue, ziel);
    s = farbschlag(s, tue);

    // 5. Zuwendung der Jahreszeit.
    if (neuPlanen) {
      const vorher = JSON.stringify(s.zuwendung.schwerpunkte);
      s = planeZuwendung(s);
      if (JSON.stringify(s.zuwendung.schwerpunkte) !== vorher) tue('plan');
    }
    if (halte.some((x) => x.art === 'jahreszeit')) s = bestaetigeZuwendung(s);

    // 6. Festtag und besondere Tage.
    if (!profil.ohneKampf) s = ligakampf(s, tue, true);
    s = festtag(s, tue);
    if (!profil.ohneKampf) s = ligakampf(s, tue, false);
    s = besondereTageNutzen(s, tue);

    // 7. Personal, Käufe, Geldnot.
    s = personal(s, tue);
    s = kaeufe(s, tue);
    if (!profil.ohneExpeditionen) s = werkbankUndExpeditionen(s, tue);
    s = drachenkauf(s, tue);
    if (profil.hoffest) s = hoffest(s, tue);
    if (profil.besuche) s = besuch(s, tue);
    s = geldnot(s, tue);
    return { stand: s, handlungen: h };
  }

  function besuch(s: Spielstand, tue: Tue): Spielstand {
    const wahl = besuchInfo(s)?.kandidaten.find((k) => k.grund === null);
    if (!wahl) return s;
    tue('besuch');
    return zeigeBesuch(s, wahl.drachenId);
  }

  /** Hoffest: die höchste Stufe, die Ruf bringt und nach der die Reserve bleibt, mit so vielen Gästen wie erlaubt, jedes Jahr eine andere Ausschreibung. */
  function hoffest(s: Spielstand, tue: Tue): Spielstand {
    for (const stufe of [...FEST_STUFEN].reverse()) {
      const gaeste = moeglicheGaeste(s).slice(0, FEST_STUFE[stufe].gaesteHoechstens);
      const a = { stufe, art: FEST_ARTEN[kalender(s.woche).jahr % FEST_ARTEN.length]!, gaeste };
      if (festRuf(s, stufe) === 0 || pruefeEigenesFest(s, a) !== null || s.gestuet.geld - festkosten(s, stufe, gaeste.length).gesamt < reserve(s)) continue;
      tue('hoffest', { gold: -festkosten(s, stufe, gaeste.length).gesamt });
      return richteFestAus(s, a);
    }
    return s;
  }

  // -------------------------------------------------------------- Namen

  function neuerName(s: Spielstand, id: string): string | null {
    for (let i = 0; i < 3 * RUFNAMEN.length; i++) {
      const basis = RUFNAMEN[namenZaehler++ % RUFNAMEN.length]!;
      const runde = Math.floor(namenZaehler / RUFNAMEN.length);
      const name = runde === 0 ? basis : `${basis} ${['der Zweite', 'die Junge', 'der Dritte'][runde % 3]}`;
      if (name.length <= 20 && !Object.values(s.drachen).some((d) => d.rufname === name) && pruefeName(s, id, name) === null) return name;
    }
    return null;
  }

  // -------------------------------------------------------------- Bewertung eigener Drachen (sichtbar)

  /** Erwartete Kopien je Zielmerkmal: sichtbar 2, sonst nach Notizbuch, sonst nach den Eltern; Gründer im Zweifel eine halbe. */
  function erwarteteKopien(s: Spielstand, id: string | null, notizbuch: Notizbuch, tiefe = 0): number[] {
    const d = id === null ? undefined : s.drachen[id];
    const merkmale = profil.zuchtziel!.merkmale;
    // Fremde Deckrüden tragen ein seltenes Merkmal kaum.
    if (!d) return merkmale.map(() => 0.02);
    const aussehen = ausdruecken(d.genom, { musterSeed: d.musterSeed }).aussehen;
    const bekannt = bekannteGenotypen(s, d.id, notizbuch);
    const eltern = s.stammbaum[d.id];
    const vonEltern = d.herkunft === 'zucht' && eltern && tiefe < 6
      ? [erwarteteKopien(s, eltern.mutter, notizbuch, tiefe + 1), erwarteteKopien(s, eltern.vater, notizbuch, tiefe + 1)] as const : null;
    return merkmale.map((m, i) => {
      if (trifftAussehen(aussehen, m.wunsch)) return 2;
      const g = bekannt[m.locus];
      if (g && g.sicherheit === 1) return g.allele.filter((a) => a === m.allel).length;
      if (!vonEltern) return 0.5;
      const [a, b] = [vonEltern[0][i]! / 2, vonEltern[1][i]! / 2];
      // Reinerbig wäre sichtbar: bleibt „eine Kopie“, gegeben höchstens eine.
      return (a + b - 2 * a * b) / Math.max(0.05, 1 - a * b);
    });
  }

  function guete(s: Spielstand, d: Drache, notizbuch: Notizbuch): number {
    if (profil.zuchtziel) {
      if (hauptart(d.artanteile) !== profil.zuchtziel.art) return -100;
      const kopien = erwarteteKopien(s, d.id, notizbuch);
      // Beide Geschlechter braucht es: Das letzte seines Geschlechts zählt mehr.
      const einzig = stallDrachen(s).filter((x) => x.id !== d.id && x.geschlecht === d.geschlecht && istZuchtreif(x, s.woche)).length === 0;
      return 20 * kopien.reduce((x, k) => x + k, 0) + (einzig ? 40 : 0);
    }
    const art = hauptart(d.artanteile) ?? zielart;
    return sichtbarerZuchtwert(aussehenVon(d, s.woche), art, bekannteIdealKopien(s, d.id, art, notizbuch));
  }

  /** Stammstarter: die drei sichtbar besten startfähigen Drachen im Stall. */
  function stammstarter(s: Spielstand): Set<string> {
    return new Set(stallDrachen(s).filter((d) => ['halbstarker', 'adult', 'alt'].includes(lebensphase(d, s.woche)))
      .sort((a, b) => standardvergleich(s, b.id).standardtreue - standardvergleich(s, a.id).standardtreue || b.erfahrung.schau - a.erfahrung.schau)
      .slice(0, 3).map((d) => d.id));
  }

  // -------------------------------------------------------------- Kinderstube und Ruhestand

  function stallAusbauen(s: Spielstand, tue: Tue): Spielstand | null {
    const preis = ausbauPreis(s, 'stall');
    if (preis === null || pruefeAusbau(s, 'stall') !== null || s.gestuet.geld < preis + reserve(s)) return null;
    tue('ausbau', { gold: -preis, text: gebaeudeStufe(s, 'stall') === 1 ? 'Fachwerkstall' : 'Steinstall' });
    return baueAus(s, 'stall');
  }

  function kinderstube(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    for (const d of kinderstubenTiere(s).filter((x) => lebensphase(x, s.woche) === 'adult')) {
      const notiz = zuchtnotizbuch(s);
      const g = guete(s, d, notiz);
      const erwachsene = stallDrachen(s).filter((x) => !x.kinderstube && ['adult', 'alt'].includes(lebensphase(x, s.woche)));
      const schwaechste = Math.min(...erwachsene.map((x) => guete(s, x, notiz)));
      let behalten = false;
      if (freieBoxen(s) > 0) {
        behalten = !zucht || erwachsene.length < 4 || g >= schwaechste - 2;
      } else if (!zucht) {
        const ausgebaut = stallAusbauen(s, tue);
        if (ausgebaut) {
          s = ausgebaut;
          behalten = true;
        }
      } else {
        // Den schwächsten Erwachsenen vermitteln, wenn das Jungtier sichtbar besser ist (Gründer zuletzt).
        const stamm = stammstarter(s);
        const schwach = erwachsene.filter((x) => pruefeVermittlung(s, x.id) === null)
          .sort((a, b) => guete(s, a, notiz) - guete(s, b, notiz) || Number(a.herkunft === 'start') - Number(b.herkunft === 'start')
            || Number(stamm.has(a.id)) - Number(stamm.has(b.id)))[0];
        if (schwach && g > guete(s, schwach, notiz) + 2) {
          const r = vermittleDrache(s, schwach.id);
          s = r.stand;
          tue('vermittlung', { gold: r.erloes, drachenId: schwach.id, text: 'Erwachsener für besseren Nachwuchs' });
          behalten = freieBoxen(s) > 0;
        } else {
          const ausgebaut = g > schwaechste ? stallAusbauen(s, tue) : null;
          if (ausgebaut) {
            s = ausgebaut;
            behalten = true;
          }
        }
      }
      if (behalten && pruefeBehalten(s, d.id) === null) {
        s = behalteJungtier(s, d.id);
        tue('kinderstube', { entscheidung: 'behalten', drachenId: d.id });
      } else if (pruefeVermittlung(s, d.id) === null) {
        const r = vermittleDrache(s, d.id);
        s = r.stand;
        tue('kinderstube', { entscheidung: 'vermittelt', gold: r.erloes, drachenId: d.id });
      }
    }
    return s;
  }

  /** Gezielte Zucht: hält zwei Boxen für Nachwuchs frei und gibt dafür die schwächsten Erwachsenen ab, nie die letzten Zuchttiere. */
  function aussortieren(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const notiz = zuchtnotizbuch(s);
    const reihe = stallDrachen(s).filter((d) => !d.kinderstube && lebensphase(d, s.woche) === 'adult' && pruefeVermittlung(s, d.id) === null)
      .sort((a, b) => guete(s, a, notiz) - guete(s, b, notiz));
    for (const d of reihe) {
      if (freieBoxen(s) >= 2) break;
      const uebrige = stallDrachen(s).filter((x) => x.id !== d.id && x.geschlecht === d.geschlecht && istZuchtreif(x, s.woche)).length;
      if (uebrige < (d.geschlecht === 'weiblich' ? 2 : 1)) continue;
      const r = vermittleDrache(s, d.id);
      s = r.stand;
      tue('vermittlung', { gold: r.erloes, drachenId: d.id, text: 'Platz für Nachwuchs' });
    }
    return s;
  }

  function ruhestand(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const stamm = stammstarter(s);
    const voll = freieBoxen(s) <= 0;
    for (const d of stallDrachen(s)) {
      const phase = lebensphase(d, s.woche);
      const veteran = alterInWochen(d, s.woche) >= 8 * 24;
      // Alte immer, Veteranen, wenn sie keine Stammstarter mehr sind und der Stall voll ist.
      if (!(phase === 'alt' || (veteran && !stamm.has(d.id) && voll))) continue;
      if (pruefeRuhestand(s, d.id) === 'Auf der Sonnenwiese ist kein Platz frei.') {
        const preis = ausbauPreis(s, 'sonnenwiese');
        if (preis !== null && s.gestuet.geld >= preis + reserve(s) && pruefeAusbau(s, 'sonnenwiese') === null) {
          s = baueAus(s, 'sonnenwiese');
          tue('ausbau', { gold: -preis, text: 'Große Sonnenwiese' });
        } else if (zucht && phase !== 'alt' && pruefeVermittlung(s, d.id) === null) {
          const r = vermittleDrache(s, d.id);
          s = r.stand;
          tue('vermittlung', { gold: r.erloes, drachenId: d.id, text: 'Veteran an einen Halter' });
          continue;
        }
      }
      if (pruefeRuhestand(s, d.id) === null) {
        s = schickeInRuhestand(s, d.id);
        tue('ruhestand', { drachenId: d.id });
      }
    }
    return s;
  }

  // -------------------------------------------------------------- Zucht

  /** Farbschlag-Ziel: der Kandidat mit dem meisten Fortschritt, sonst Albino (das Lehrgen der Gründer). */
  function farbziel(s: Spielstand): Farbziel | null {
    const k = farbschlagFortschritt(s).find((x) => !x.anerkannt && (x.tiere.length > 0 || x.traeger > 0));
    if (k) return { art: k.art, locus: k.locus, allel: k.allel, auspraegung: k.auspraegung };
    if (s.zucht.farbschlaege.some((x) => x.locus === 'ALB')) return null;
    return { art: zielart, locus: 'ALB', allel: 'a', auspraegung: 'Albino' };
  }

  function verpaarung(s0: Spielstand, tue: Tue, notizbuch: Notizbuch, ziel: Farbziel | null): Spielstand {
    let s = s0;
    const weibchen = stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && !d.kinderstube && istZuchtreif(d, s.woche));
    for (const w of weibchen) {
      const art = hauptart(w.artanteile) ?? zielart;
      const wAussehen = aussehenVon(w, s.woche);
      const wKopien = bekannteIdealKopien(s, w.id, art, notizbuch);
      const wTreffer = trefferJeMerkmal(wAussehen, art);
      const wZiel = zielKopien(s, w.id, wAussehen, ziel, notizbuch);
      type Kandidat = { id: string; wert: number; gebuehr: number; partner: 'eigen' | 'rueckdeckung' | 'deckrued' };
      const kandidaten: Kandidat[] = [];
      const bewerte = (id: string, aussehen: Aussehen, kopien: Record<string, number | null>, vArt: string, vZiel: number | null) => {
        const v = verpaarungsvorschau(s, w.id, id);
        if (v.grund !== null || v.partner === null || v.inzucht >= (profil.zuchtziel ? 0.4 : 0.13)) return;
        // Nur dieselbe Art: Mischlinge haben keinen Standard.
        if (vArt !== artBezeichnung(w.artanteile)) return;
        const pTreffer = trefferJeMerkmal(aussehen, art);
        let summe = 0;
        let gewichte = 0;
        for (let i = 0; i < wTreffer.length; i++) {
          const a = wTreffer[i]!;
          const b = pTreffer[i]!;
          const ta = merkmalWert(art, a.treffer, a.locus, wKopien);
          const tb = merkmalWert(art, b.treffer, a.locus, kopien);
          gewichte += a.gewicht;
          // Im Mittel bekommt der Nachwuchs die Hälfte von jedem; was der Partner ergänzt, zählt etwas mehr.
          summe += a.gewicht * (0.5 * (ta + tb) + 0.15 * Math.max(0, tb - ta));
        }
        let wert = gewichte > 0 ? (100 * summe) / gewichte : 0;
        // Farbschlag als Ziel: Träger × Träger (oder Merkmalsträger) bringt Tiere für den Farbschlag.
        if (ziel && ziel.art === art && (wZiel ?? 0) > 0 && (vZiel ?? 0) > 0) wert += zucht ? 3 : 4;
        if (profil.zuchtziel) {
          const w2 = erwarteteKopien(s, w.id, notizbuch);
          const v2 = erwarteteKopien(s, id, notizbuch);
          // Fortschritt für alle Merkmale zugleich; der kleine Sockel hält Paarungen vergleichbar, denen noch eines fehlt.
          wert = 1000 * w2.reduce((x, k, i) => x * (0.1 + (k / 2) * (v2[i]! / 2)), 1) + 5 * [...w2, ...v2].reduce((x, k) => x + k, 0);
        }
        wert -= 30 * v.inzucht;
        kandidaten.push({ id, wert, gebuehr: v.gebuehr, partner: v.partner });
      };
      for (const m of stallDrachen(s).filter((x) => x.geschlecht === 'maennlich')) {
        const a = aussehenVon(m, s.woche);
        bewerte(m.id, a, bekannteIdealKopien(s, m.id, art, notizbuch), artBezeichnung(m.artanteile), zielKopien(s, m.id, a, ziel, notizbuch));
      }
      for (const e of zuchtbuch(s).filter((x) => x.rueckdecker)) {
        bewerte(e.id, e.aussehen, bekannteIdealKopien(s, e.id, art, notizbuch), e.art, zielKopien(s, e.id, e.aussehen, ziel, notizbuch));
      }
      for (const r of deckkatalog(s).filter((x) => !x.genutzt)) bewerte(r.id, r.aussehen, zertifikatKopien(r.zertifikate, art), r.art, null);
      // Gebühr: Der zuchtorientierte zahlt eher für einen besseren Rüden, der bindungsorientierte spart lieber.
      const frei = s.gestuet.geld - reserve(s);
      const nutzen = (k: Kandidat) => k.wert - k.gebuehr / (zucht ? 40 : 20);
      const wahl = kandidaten.filter((k) => k.gebuehr === 0 || k.gebuehr <= frei).sort((a, b) => nutzen(b) - nutzen(a))[0];
      if (!wahl || pruefeVerpaarung(s, w.id, wahl.id) !== null) continue;
      const r = verpaareDrachen(s, w.id, wahl.id);
      s = r.stand;
      tue('verpaarung', { gold: -r.ergebnis.gebuehr, drachenId: w.id, partner: wahl.partner, eier: r.ergebnis.eier.length });
    }
    return s;
  }

  /** Wert eines Eis aus dem, was Schierlampe und Geräte zeigen (ohne Geräte nur aus der Schale). */
  function eiWert(s: Spielstand, e: Ei, ziel: Farbziel | null): number {
    const info = eiInfo(s, e.id);
    const art = hauptart(e.artanteile) ?? zielart;
    const gewichte = idealstandardVon(art)?.gewichte ?? {};
    let wert = 0;
    if (profil.zuchtziel) {
      // Weiß sieht man der Schale an, was die Geräte zeigen, dem Ei; sonst zählt, was die Eltern erwarten lassen.
      const hell = eiAussehen(e).schale;
      const notizbuch = zuchtnotizbuch(s);
      const eltern = [erwarteteKopien(s, e.mutter, notizbuch), erwarteteKopien(s, e.vater, notizbuch)];
      profil.zuchtziel.merkmale.forEach((m, i) => {
        const gen = info.gene.find((x) => x.locus === m.locus);
        if (m.locus === 'ALB' && hell.s < 0.1 && hell.l > 0.9) wert += 200;
        else if (gen) wert += 50 * gen.allele.filter((x) => x === m.allel).length ** 2;
        else wert += 25 * (eltern[0]![i]! + eltern[1]![i]!);
      });
      return wert + 10 * (info.schierlampe?.schlupfchance ?? 0) + 0.01 * zufall.zahl();
    }
    for (const z of info.zuchtziele) {
      if (z.kopien === null) continue;
      const g = gewichte[z.merkmal] ?? 1;
      wert += rezessiv(art, z.locus) ? g * (z.kopien === 2 ? 10 : z.kopien === 1 ? 3 : 0) : g * 5 * z.kopien;
    }
    const schale = eiAussehen(e);
    // Ohne Geräte: Streifen auf der Schale und eine fast weiße Schale (Albino) erkennt man selbst.
    if (info.zuchtziele.every((z) => z.kopien === null) && schale.muster === 'gestreift') wert += 8;
    const albino = schale.schale.s < 0.1 && schale.schale.l > 0.9;
    if (ziel?.locus === 'ALB' && albino) wert += zucht ? 6 : 10;
    const zielGen = ziel ? info.gene.find((x) => x.locus === ziel.locus) : undefined;
    if (ziel && zielGen && ziel.locus !== 'ALB') wert += 3 * zielGen.allele.filter((a) => a === ziel.allel).length;
    if (info.schierlampe) {
      wert += 10 * info.schierlampe.schlupfchance;
      if (zucht && info.schierlampe.weibchenWahrscheinlichkeit > 0.5) wert += 3;
    }
    return wert + 0.01 * zufall.zahl();
  }

  function eier(s0: Spielstand, tue: Tue, ziel: Farbziel | null): Spielstand {
    let s = s0;
    const gelagert = Object.values(s.eier).filter((e) => e.zustand === 'gelagert')
      .map((e) => ({ e, wert: eiWert(s, e, ziel) })).sort((a, b) => b.wert - a.wert);
    for (const { e } of gelagert) {
      const unterwegs = Object.values(s.eier).filter((x) => x.zustand === 'nest').length
        + stallDrachen(s).filter((d) => lebensphase(d, s.woche) === 'schluepfling').length;
      // Platz zu Hause: die Kinderstube, beim bindungsorientierten auch freie Boxen (eine bleibt frei).
      const plaetze = freieKinderstubenPlaetze(s) + (profil.zuchtziel ? freieBoxen(s) : zucht ? 0 : Math.max(0, freieBoxen(s) - 1));
      if (freieNester(s) > 0 && plaetze - unterwegs > 0) {
        s = bruteAus(s, e.id);
        tue('brut', { text: e.id });
      } else {
        const r = gibEiAb(s, e.id);
        s = r.stand;
        tue('eiAbgabe', { gold: r.erloes, text: r.halter.name });
      }
    }
    return s;
  }

  function zuchtbuchPflegen(s0: Spielstand, tue: Tue, ziel: Farbziel | null): Spielstand {
    let s = s0;
    const neu = Object.values(s.drachen).filter((d) => d.status === 'halter' && d.herkunft === 'zucht' && !gesehen.has(d.id));
    if (neu.length === 0) return s;
    const notiz = zuchtnotizbuch(s);
    const wertVon = (d: Drache): number => {
      if (profil.zuchtziel) return 45 + guete(s, d, notiz) / 3 + (d.geschlecht === 'maennlich' ? 2 : -20);
      const art = hauptart(d.artanteile) ?? zielart;
      const aussehen = aussehenVon(d, s.woche);
      let w = sichtbarerZuchtwert(aussehen, art, bekannteIdealKopien(s, d.id, art, notiz));
      const zk = zielKopien(s, d.id, aussehen, ziel, notiz);
      if (zk === 2) w += 15;
      else if (zk === 1) w += 4;
      // Männchen können zurückdecken.
      if (d.geschlecht === 'maennlich') w += 2;
      return w;
    };
    const schwelle = zucht ? 58 : 62;
    for (const d of neu) {
      gesehen.add(d.id);
      if (lebensphase(d, s.woche) === 'alt') continue;
      const wert = wertVon(d);
      if (wert < schwelle || s.gestuet.geld < reserve(s) / 2) continue;
      if (freieZuchtbuchPlaetze(s) > 0) {
        if (pruefeEintragung(s, d.id) === null) {
          s = trageInZuchtbuchEin(s, d.id);
          tue('zuchtbuch', { gold: -15, drachenId: d.id });
        }
        continue;
      }
      const schwaechster = s.zucht.zuchtbuch.map((id) => s.drachen[id]).filter((x): x is Drache => x !== undefined)
        .sort((a, b) => wertVon(a) - wertVon(b))[0];
      if (schwaechster && wert > wertVon(schwaechster) + 4 && pruefeEintragung(s, d.id, schwaechster.id) === null) {
        s = trageInZuchtbuchEin(trageAusZuchtbuch(s, schwaechster.id), d.id);
        tue('zuchtbuch', { gold: -15, drachenId: d.id, text: 'ersetzt' });
      }
    }
    return s;
  }

  function farbschlag(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    for (const f of farbschlagFortschritt(s).filter((x) => x.bereit)) {
      const name = (f.locus === 'ALB' ? `${s.gestuet.name}er Schnee` : `${s.gestuet.name}er ${f.auspraegung}`).slice(0, 30);
      const a = { art: f.art, locus: f.locus, allel: f.allel, name };
      if (pruefeFarbschlag(s, a) !== null) continue;
      s = meldeFarbschlagAn(s, a).stand;
      tue('farbschlag', { gold: -100, text: f.auspraegung });
    }
    return s;
  }

  // -------------------------------------------------------------- Zuwendung

  function planeZuwendung(s: Spielstand): Spielstand {
    const plan: Schwerpunkt[] = [];
    const dazu = (sp: Schwerpunkt) => {
      if (plan.length < 5 && pruefeSchwerpunktZiel(s, sp) === null && !plan.some((x) => x.ziel === sp.ziel && x.taetigkeit === sp.taetigkeit)) plan.push(sp);
    };
    const imStall = stallDrachen(s);
    const jung = imStall.filter((d) => ['schluepfling', 'jungdrache', 'halbstarker'].includes(lebensphase(d, s.woche)))
      .sort((a, b) => b.geschluepft - a.geschluepft);
    const erwachsene = imStall.filter((d) => ['adult', 'alt'].includes(lebensphase(d, s.woche)));
    const stamm = stammstarter(s);
    // Schautiere pflegen (Glanz), alle anderen spielen für Bindung.
    const pflege = (d: Drache): Schwerpunkt => ((disziplin.get(d.id) ?? 'schau') === 'schau'
      ? { taetigkeit: 'pflegen', ziel: d.id } : { taetigkeit: 'spielen', ziel: d.id });
    if (zucht) {
      const starter = erwachsene.filter((d) => stamm.has(d.id))
        .sort((a, b) => standardvergleich(s, b.id).standardtreue - standardvergleich(s, a.id).standardtreue);
      for (const d of starter) dazu(pflege(d));
      for (const d of jung.slice(0, 2)) dazu({ taetigkeit: 'spielen', ziel: d.id });
      for (const d of starter) dazu({ taetigkeit: 'spielen', ziel: d.id });
      for (const d of erwachsene) dazu({ taetigkeit: 'spielen', ziel: d.id });
    } else {
      for (const d of jung) dazu({ taetigkeit: 'spielen', ziel: d.id });
      const nachBindung = [...erwachsene].sort((a, b) => a.bindung - b.bindung);
      for (const d of nachBindung.filter((x) => x.bindung < 80)) dazu({ taetigkeit: 'spielen', ziel: d.id });
      for (const d of erwachsene.filter((x) => stamm.has(x.id))) dazu(pflege(d));
      for (const d of nachBindung) dazu({ taetigkeit: 'spielen', ziel: d.id });
      for (const d of ruhestaendler(s)) dazu({ taetigkeit: 'spielen', ziel: d.id });
    }
    const liste: (Schwerpunkt | null)[] = [...plan];
    while (liste.length < 5) liste.push(null);
    return { ...s, zuwendung: { ...s.zuwendung, schwerpunkte: liste, frei: [] } };
  }

  // -------------------------------------------------------------- Festtag

  /** Rang einer Aussicht für die Liga-Wahl: höchste Liga mit Podestchance, sonst die beste Einschätzung. */
  function aussichtsRang(a: Startaussicht, ehrenstart = false): number {
    const e = EINSCHAETZUNG_RANG[a.einschaetzung] ?? 0;
    const l = LIGA_RANG[a.veranstaltung.liga];
    if (ehrenstart) return 1000 * (1 + l) + 100 * e;
    if (a.zahlen) {
      // Mit Messstand: Platz und Preisgeld bei durchschnittlichem Spiel, dazu der Ruf.
      const stufe = a.zahlen.stufen[1]!;
      const ruf = LIGEN[a.veranstaltung.liga].ruf[stufe.platz - 1] ?? 0;
      return (stufe.platz <= 3 ? 1000 * (1 + l) : 0) + stufe.preisgeld + 15 * ruf - a.startgebuehr - 10 * stufe.platz;
    }
    return e >= 2 ? 1000 * (1 + l) + 100 * e : 100 * e - 10 * l;
  }

  /** Rang im heutigen Stand; ein Ehrengast zieht die Königliche Liga vor, solange dort Ruf zu holen ist. */
  const rangHeute = (s: Spielstand, a: Startaussicht): number =>
    aussichtsRang(a, s.gestuet.ruf < 100 && istEhrengastBei(s.drachen[a.drachenId]!, a.veranstaltung));

  /** Beste Veranstaltung des Festtags für einen Drachen (nach Aussicht); merkt die bessere Disziplin. */
  function bestesZiel(s: Spielstand, f: Festtag, d: Drache): Startaussicht | null {
    const moeglich: Startaussicht[] = [];
    const beste = new Map<Disziplin, number>();
    for (const v of f.veranstaltungen) {
      if (profil.ohneKampf && v.disziplin === 'kampf') continue;
      if (pruefeStart(s, v.id, d.id) !== null) continue;
      // Höhere Ligen kosten mehr: dort nur mit etwas Geld über der Startgebühr.
      if (v.liga !== 'dorf' && s.gestuet.geld < v.startgebuehr + 100) continue;
      const a = startaussicht(s, v.id, d.id);
      const rang = (EINSCHAETZUNG_RANG[a.einschaetzung] ?? 0) + 4 * LIGA_RANG[v.liga];
      beste.set(v.disziplin, Math.max(beste.get(v.disziplin) ?? -1, rang));
      // Den Ligakampf nennt er eigens (`ligakampf`): Er belegt keine Nennung.
      if (wertetAlsLiga(v.disziplin)) continue;
      if (a.einschaetzung === 'chancenlos') continue;
      // Außenseiter nur in der Dorfliga (billig, bringt Erfahrung).
      // Ein Ehrengast (ADR 0047) lohnt sich auch als Außenseiter: Ihm bringt schon die obere Hälfte Ruf.
      if (a.einschaetzung === 'aussenseiter' && v.liga !== 'dorf' && !istEhrengastBei(d, v)) continue;
      moeglich.push(a);
    }
    // Die beste Disziplin (bei Gleichstand die frühere in `DISZIPLINEN`), sobald mindestens zwei zur Wahl stehen.
    if (beste.size >= 2) disziplin.set(d.id, [...beste].reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && DISZIPLINEN.indexOf(b[0]) < DISZIPLINEN.indexOf(a[0])) ? b : a))[0]);
    return moeglich.sort((a, b) => rangHeute(s, b) - rangHeute(s, a))[0] ?? null;
  }

  function festtag(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const f = festtagDerWoche(s, s.woche);
    if (!f || nennungen(s, f.id).frei <= 0) return s;
    // Geschonte Stammstarter (Blessur aus dem Kampf) fehlen heute: für die Messung.
    for (const d of stallDrachen(s)) if (stammstarter(s).has(d.id) && schonungsGrund(s, d.id) !== null) tue('schonung', { drachenId: d.id });
    const kandidaten = (x: Spielstand) => stallDrachen(x).filter((d) => ['halbstarker', 'adult', 'alt'].includes(lebensphase(d, x.woche)))
      .map((d) => bestesZiel(x, f, d)).filter((a): a is Startaussicht => a !== null)
      .sort((a, b) => rangHeute(x, b) - rangHeute(x, a)).slice(0, nennungen(x, f.id).frei);
    let liste = kandidaten(s);
    if (liste.length === 0) return s;
    // Selbst führen: wo das Spiel den Platz entscheidet (mit Zahlen), sonst der unsicherste Podestplatz der höchsten Liga;
    // der bindungsorientierte führt bei Gleichstand den Drachen mit der geringeren Bindung.
    const selbstRang = (a: Startaussicht) => 10 * (a.zahlen ? a.zahlen.stufen[0]!.platz - a.zahlen.stufen[2]!.platz : 0)
      + 3 * LIGA_RANG[a.veranstaltung.liga] + (a.einschaetzung === 'podium' ? 2 : a.einschaetzung === 'aussenseiter' ? 1 : 0)
      - (zucht ? 0 : (s.drachen[a.drachenId]?.bindung ?? 0) / 50);
    const waehleSelbst = (l: readonly Startaussicht[]) => [...l].sort((a, b) => selbstRang(b) - selbstRang(a))[0]!;
    let selbst = waehleSelbst(liste);
    // Starten: zuerst der selbst geführte Start, dann die übrigen.
    for (const a of [selbst, ...liste.filter((x) => x !== selbst)]) {
      const aussicht = startaussicht(s, a.veranstaltung.id, a.drachenId);
      if (aussicht.grund !== null || aussicht.einschaetzung === 'chancenlos') continue;
      const v = a.veranstaltung;
      const fuehrung = a === selbst && aussicht.selbstMoeglich ? 'selbst' as const : 'personal' as const;
      const r0 = bereiteStartVor(s, v.id, a.drachenId, { fuehrung });
      const p = Math.min(1, Math.max(0, profil.p + 0.15 * zufall.gauss()));
      const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, fuehrung === 'selbst' ? p : 'coach');
      s = r.stand;
      if (fuehrung === 'personal') personalStarts.push({ woche: s.woche, disziplin: v.disziplin });
      const gestundet = r0.vorbereitung.start.gestundet ?? 0;
      tue('start', {
        gold: r.ergebnis.preisgeld - v.startgebuehr,
        start: {
          liga: v.liga, disziplin: v.disziplin, ...(r.ergebnis.platz !== undefined ? { platz: r.ergebnis.platz } : {}), teilnehmer: r.ergebnis.teilnehmer, selbst: fuehrung === 'selbst',
          einschaetzung: aussicht.einschaetzung, preisgeld: r.ergebnis.preisgeld, gebuehr: v.startgebuehr - gestundet + (r.ergebnis.einbehalten ?? 0), ruf: r.ergebnis.rufAenderung,
          drachenId: a.drachenId, ...(r.ergebnis.blessurBis !== undefined ? { blessur: true as const } : {}),
        },
      });
    }
    return s;
  }

  /**
   * Kampfliga: je Liga, die der Ruf öffnet (höchste zuerst), ein Kämpfer – der noch nicht genannte Drache mit der besten
   * Einschätzung; chancenlos nie, Außenseiter nur in der Dorfliga. Den ersten Kampf führt er selbst.
   */
  function ligakampf(s0: Spielstand, tue: Tue, nurStarke: boolean): Spielstand {
    let s = s0;
    const f = festtagDerWoche(s, s.woche);
    if (!f) return s;
    const mindestens = nurStarke ? EINSCHAETZUNG_RANG['podium']! : 0;
    for (const v of [...f.veranstaltungen].filter((x) => wertetAlsLiga(x.disziplin)).sort((a, b) => LIGA_RANG[b.liga] - LIGA_RANG[a.liga])) {
      if (v.liga !== 'dorf' && s.gestuet.geld < v.startgebuehr + 100) continue;
      const kandidaten = stallDrachen(s).filter((d) => pruefeStart(s, v.id, d.id) === null).map((d) => startaussicht(s, v.id, d.id))
        .filter((a) => a.einschaetzung !== 'chancenlos' && (a.einschaetzung !== 'aussenseiter' || v.liga === 'dorf'))
        .filter((a) => (EINSCHAETZUNG_RANG[a.einschaetzung] ?? 0) >= mindestens)
        .sort((a, b) => (EINSCHAETZUNG_RANG[b.einschaetzung] ?? 0) - (EINSCHAETZUNG_RANG[a.einschaetzung] ?? 0));
      const a = kandidaten[0];
      if (!a) continue;
      const fuehrung: 'selbst' | 'personal' = a.selbstMoeglich ? 'selbst' : 'personal';
      const r0 = bereiteStartVor(s, v.id, a.drachenId, { fuehrung });
      const p = Math.min(1, Math.max(0, profil.p + 0.15 * zufall.gauss()));
      const r = werteStartAus(r0.stand, r0.vorbereitung.start.id, fuehrung === 'selbst' ? p : 'coach');
      s = r.stand;
      if (fuehrung === 'personal') personalStarts.push({ woche: s.woche, disziplin: v.disziplin });
      const gestundet = r0.vorbereitung.start.gestundet ?? 0;
      tue('start', {
        gold: r.ergebnis.preisgeld - v.startgebuehr,
        start: {
          liga: v.liga, disziplin: v.disziplin,
          ...(r.ergebnis.ligakampf ? { ausgang: r.ergebnis.ligakampf.ausgang } : r.ergebnis.platz !== undefined ? { platz: r.ergebnis.platz } : {}),
          teilnehmer: r.ergebnis.teilnehmer,
          selbst: fuehrung === 'selbst', einschaetzung: a.einschaetzung, preisgeld: r.ergebnis.preisgeld,
          gebuehr: v.startgebuehr - gestundet + (r.ergebnis.einbehalten ?? 0), ruf: r.ergebnis.rufAenderung,
          drachenId: a.drachenId, ...(r.ergebnis.blessurBis !== undefined ? { blessur: true as const } : {}),
        },
      });
    }
    return s;
  }

  // -------------------------------------------------------------- Besondere Tage

  function besondereTageNutzen(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    // Gegen Ende der Jahreszeit (ab ihrer fünften Woche) die übrigen Tage: Technik oder Ausflug.
    const wocheInSaison = (kalender(s.woche).wocheImJahr - 1) % 6;
    if (wocheInSaison < 4) return s;
    let runde = 0;
    while (besondereTage(s).uebrig > 0 && runde++ < 4) {
      const startfaehig = stallDrachen(s).filter((d) => ['halbstarker', 'adult'].includes(lebensphase(d, s.woche)));
      const stamm = stammstarter(s);
      // Zuchtorientiert eher Techniken für die Starter, bindungsorientiert eher Ausflüge.
      // Wartet ein Schritt einer Schatzsuche oder eines Abenteuers (nach Ausrüsten), geht der Ausflug vor.
      s = ruesteAus(s, tue);
      const technikZuerst = abenteuerZiele(s).length === 0 && (zucht ? tagRunde % 3 !== 2 : tagRunde % 3 === 0);
      tagRunde++;
      const technik = technikZuerst ? waehleTechnik(s, startfaehig.filter((d) => stamm.has(d.id))) : null;
      if (technik) {
        s = uebeTechnik(s, technik.drachenId, technik.technikId).stand;
        tue('tag', { tag: 'technik', drachenId: technik.drachenId });
        continue;
      }
      const ausflug = waehleAusflug(s);
      if (ausflug) {
        const b = ausflug.geruecht
          ? geheGeruechtNach(s, ausflug.drachenId, ausflug.geruecht, ausflug.ziel)
          : beginneAusflug(s, ausflug.drachenId, ausflug.ziel);
        const geldVorher = b.stand.gestuet.geld;
        const fundeVorher = b.stand.trophaeenzimmer.fundstuecke.length;
        let aktuell: AusflugSzene | null = b.szene;
        let standAusflug = b.stand;
        let probe: Handlung['probe'];
        let schritte = 0;
        while (aktuell && schritte++ < 20) {
          const wahl = waehleAusflugsWahl(aktuell);
          const r = waehleImAusflug(standAusflug, wahl, probeSpielen(standAusflug, wahl));
          standAusflug = r.stand;
          if (r.ergebnis.probe) probe = { art: r.ergebnis.probe.art, gelungen: r.ergebnis.probe.gelungen };
          aktuell = r.ergebnis.folge;
        }
        s = standAusflug;
        tue('tag', {
          tag: 'ausflug', drachenId: ausflug.drachenId, gold: Math.round((s.gestuet.geld - geldVorher) * 10) / 10,
          ...(probe ? { probe } : {}),
          ...((s.trophaeenzimmer.fundstuecke.length) > fundeVorher ? { schatz: true } : {}),
        });
        continue;
      }
      const ersatz = waehleTechnik(s, startfaehig);
      if (!ersatz) break;
      s = uebeTechnik(s, ersatz.drachenId, ersatz.technikId).stand;
      tue('tag', { tag: 'technik', drachenId: ersatz.drachenId });
    }
    return s;
  }

  /** Technik: begonnene zuerst, sonst eine der 3 dauerhaften Kampftechniken für erfahrene Kämpfer. */
  function waehleTechnik(s: Spielstand, drachen: readonly Drache[]): { drachenId: string; technikId: string } | null {
    const optionen: { drachenId: string; technikId: string; wert: number }[] = [];
    for (const d of drachen) {
      for (const t of Object.values(TECHNIKEN)) {
        if (pruefeTechnik(s, d.id, t.id) !== null) continue;
        const fortschritt = d.techniken?.[t.id] ?? 0;
        optionen.push({ drachenId: d.id, technikId: t.id, wert: 2 * fortschritt + 1 + d.erfahrung[t.anwendung.disziplin] / 100 });
      }
    }
    return optionen.sort((a, b) => b.wert - a.wert)[0] ?? null;
  }

  /** Bevorzugte Wahl in einer Ausflugsszene: eine abschließende Wahl aus den Daten zuerst, sonst zufällig unter den möglichen. */
  function waehleAusflugsWahl(szene: AusflugSzene): WahlIndex {
    const moeglich = szene.wahl.filter((w) => w.moeglich);
    const def = AUSFLUG_SZENEN.find((x) => x.id === szene.szeneId);
    const abschluss = def ? moeglich.find((w) => wahlAn(def, w.index)?.ergebnis.schliesstAb === true) : undefined;
    if (abschluss) return abschluss.index;
    return moeglich[zufall.ganzzahl(0, moeglich.length - 1)]!.index;
  }

  /**
   * Ziele, an denen laut Abenteuerbuch ein Schritt einer Schatzsuche oder eines Abenteuers wartet und nichts mehr fehlt,
   * oder eine Szene, die ein gefertigter Schlüssel öffnet (im Buch als bekannt, noch nicht erlebt).
   */
  function abenteuerZiele(s: Spielstand): string[] {
    return abenteuerbuch(s).seiten.flatMap((p) => p.eintraege.flatMap((e) => {
      switch (e.art) {
        case 'schatzsuche':
        case 'abenteuer':
          return e.naechste.flatMap((n) => (n.fehltIds.length === 0 ? [n.ziel] : []));
        case 'szene':
          return e.zustand === 'geruecht' ? [p.ziel] : [];
        case 'expedition':
          return [];
        default:
          return e satisfies never;
      }
    }));
  }

  /** Kauft beim Händler, was laut Abenteuerbuch für den nächsten Schritt fehlt (wenn die Reserve bleibt). */
  function ruesteAus(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const fehlt = abenteuerbuch(s).seiten.flatMap((p) => p.eintraege).flatMap((e) => {
      switch (e.art) {
        case 'schatzsuche':
        case 'abenteuer':
          return e.naechste.flatMap((n) => n.fehltIds);
        case 'szene':
        case 'expedition':
          return [];
        default:
          return e satisfies never;
      }
    });
    for (const id of new Set(fehlt)) {
      const g = gegenstandsAngebot(s).find((x) => x.id === id && x.grund === null);
      if (!g || s.gestuet.geld - g.preis! < reserve(s)) continue;
      s = kaufeGegenstand(s, g.id);
      tue('ausruestung', { gold: -g.preis!, text: g.id });
    }
    return s;
  }

  /** Probe einer Wahl: Disziplin wie das Minispiel (p um das Profil), „Karte lesen“ allein. */
  function probeSpielen(s: Spielstand, wahl: number): ProbenAusfuehrung | undefined {
    const p = ausflugsProbe(s, wahl);
    if (!p) return undefined;
    switch (p.art) {
      case 'karte': return 'allein';
      case 'disziplin': {
        const q = Math.min(1, Math.max(0, profil.p + 0.15 * probenZufall.gauss()));
        switch (p.disziplin) {
          case 'rennen': return { zeit: ergebnisBeiP('rennen', alsLeistung('rennen', p.bezug), q) };
          case 'zielschiessen':
            switch (p.mass) {
              case 'ergebnis': return { punkte: ergebnisBeiP('zielschiessen', alsLeistung('zielschiessen', p.bezug), q) };
              case 'ziele': return { gefallen: zieleBeiFuehrung(p.aufgabe, p.seed, q).gefallen };
              default: return p.mass satisfies never;
            }
          case 'kampf': return 'allein';
          default: return p satisfies never;
        }
      }
      default: return p satisfies never;
    }
  }

  /**
   * Ausflug: zuerst ein Ziel, an dem eine Schatzsuche weitergeht (mit einem Drachen, der hin kann); sonst der Drache mit
   * der geringsten Bindung (zuchtorientiert: ein Starter), reitend, wenn es geht.
   */
  function waehleAusflug(s: Spielstand): { drachenId: string; ziel: string; geruecht?: GeruechtId } | null {
    const offen = abenteuerZiele(s);
    if (offen.length > 0) {
      for (const x of eigeneDrachen(s).sort((a, b) => a.bindung - b.bindung)) {
        const spur = geruechtSpuren(s, x.id).find((sp) => sp.grund === null);
        if (spur) return { drachenId: x.id, ziel: spur.ziel, geruecht: spur.geruecht };
        const ziel = ausflugsziele(s, x.id).find((z) => z.grund === null && offen.includes(z.id));
        if (ziel) return { drachenId: x.id, ziel: ziel.id };
      }
    }
    const stamm = stammstarter(s);
    const d = eigeneDrachen(s).filter((x) => ausflugsziele(s, x.id).some((z) => z.grund === null))
      .sort((a, b) => (zucht ? Number(stamm.has(b.id)) - Number(stamm.has(a.id)) : 0) || a.bindung - b.bindung)[0];
    if (!d) return null;
    const ziele = ausflugsziele(s, d.id).filter((x) => x.grund === null);
    // Neugier: jedes zweite Mal ein Ziel, an dem es laut Abenteuerbuch noch etwas zu entdecken gibt.
    const neu = ziele.filter((x) => abenteuerbuchSeite(s, x.id)?.mehrZuEntdecken ?? true);
    if (neu.length > 0 && neugierZufall.chance(0.5)) {
      const z = neu[neugierZufall.ganzzahl(0, neu.length - 1)]!;
      return pruefeAusflug(s, d.id, z.id) === null ? { drachenId: d.id, ziel: z.id } : null;
    }
    const ziel = ziele.find((x) => x.reiten) ?? ziele[zufall.ganzzahl(0, ziele.length - 1)]!;
    return pruefeAusflug(s, d.id, ziel.id) === null ? { drachenId: d.id, ziel: ziel.id } : null;
  }

  // -------------------------------------------------------------- Personal, Käufe, Geldnot

  function personal(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    // Coach der Stufe 3, wenn das Personal in den letzten zwölf Wochen mindestens vier Starts der Disziplin führte.
    for (const [diszi, id] of [['schau', 'handlerin-ammerland'], ['rennen', 'flugjockey-wendel'], ['zielschiessen', 'schiessmeister-konrad']] as const) {
      const zuletzt = personalStarts.filter((x) => x.disziplin === diszi && x.woche > s.woche - 12).length;
      const hat = s.personal.some((p) => p.rolle === 'coach' && p.disziplin === diszi);
      const k = personalKandidaten(s).find((x) => x.id === id);
      if (k && !profil.ohneCoach && !hat && zuletzt >= 4 && s.gestuet.geld >= k.handgeld + 12 * k.gehalt + reserve(s)) {
        s = stellePersonalEin(s, id);
        tue('personal', { gold: -k.handgeld, text: k.name });
      }
    }
    // Lehrauftrag: ein Coach ohne Auftrag lehrt dem besten Starter seiner Disziplin die Meistertechnik.
    if (!profil.ohneTrainingsplatz) {
      const stamm = [...stammstarter(s)];
      for (const coach of s.personal.filter((p) => p.rolle === 'coach' && p.disziplin !== 'alle' && !p.lehrauftrag)) {
        const wahl = stamm.filter((id) => disziplin.get(id) === coach.disziplin)
          .flatMap((id) => Object.values(TECHNIKEN).map((t) => ({ id, t: t.id })))
          .find((x) => pruefeLehrauftrag(s, coach.id, x.id, x.t) === null);
        if (wahl) {
          s = beginneLehrauftrag(s, coach.id, wahl.id, wahl.t);
          tue('personal', { text: `${coach.name} lehrt`, drachenId: wahl.id });
        }
      }
    }
    // Wird das Geld knapp (weniger als drei Wochen der laufenden Kosten), geht die teuerste entlassbare Person.
    const z = s.zeit.zeitraum;
    const jeWoche = z.wochen > 0 ? z.finanzen.ausgaben / z.wochen : 12 * eigeneDrachen(s).length;
    const teuer = s.personal.filter((p) => pruefeEntlassen(s, p.id) === null).sort((a, b) => b.gehalt - a.gehalt)[0];
    if (teuer && s.gestuet.geld < 3 * jeWoche) {
      s = entlassePersonal(s, teuer.id);
      tue('personal', { text: `entlässt ${teuer.name}` });
    }
    return s;
  }

  /** Disziplin, in der die meisten Stammstarter antreten (sonst die Schau). */
  function hauptdisziplin(s: Spielstand): Disziplin {
    const zahl = (x: Disziplin) => [...stammstarter(s)].filter((id) => disziplin.get(id) === x).length;
    return [...DISZIPLINEN].sort((a, b) => zahl(b) - zahl(a))[0]!;
  }

  function belegt(s: Spielstand): number {
    return stallDrachen(s).filter((d) => !d.kinderstube && lebensphase(d, s.woche) !== 'schluepfling').length;
  }

  function kaeufe(s0: Spielstand, tue: Tue): Spielstand {
    const s = s0;
    const stallVoll = belegt(s) >= kapazitaet(s, 'stall');
    const wartend = kinderstubenTiere(s).length > 0;
    type Posten = { was: string; preis: number | null; noetig: boolean; aktion: () => Spielstand; art: 'kauf' | 'ausbau' };
    // Kein Platz im Labor (oder noch kein Labor): Dann ist der Ausbau des Labors dran, nicht das Gerät.
    const laborVoll = (g: GeraetId) => laborSperre(s, g) !== null;
    const geraet = (g: GeraetId): Posten => ({
      was: GERAETE[g].name, preis: geraetPreis(s, g), noetig: !s.geraete.includes(g) && !laborVoll(g), aktion: () => kaufeGeraet(s, g), art: 'kauf',
    });
    const bau = (g: GebaeudeId, noetig: boolean): Posten => ({
      was: `${g} Stufe ${gebaeudeStufe(s, g) + 1}`, preis: ausbauPreis(s, g), noetig: noetig && pruefeAusbau(s, g) === null, aktion: () => baueAus(s, g), art: 'ausbau',
    });
    const laborGeraete: GeraetId[] = ['messstand', 'pigmentprisma', 'knochenleuchte', 'musterlinse', 'skelettspiegel', 'erbfolgeAbakus', 'blutprobenkasten'];
    const laborNoetig = laborGeraete.some((g) => !s.geraete.includes(g) && laborVoll(g));
    // Trainingsplatz: die Anlage der Hauptdisziplin, Stufe 2 erst mit einem Coach dieser Disziplin.
    const haupt = hauptdisziplin(s);
    const anlage = ANLAGE_DER_DISZIPLIN[haupt];
    const mitPlatz = !profil.ohneTrainingsplatz;
    const anlage1 = bau(anlage, mitPlatz && gebaeudeStufe(s, anlage) === 0);
    const anlage2 = bau(anlage, mitPlatz && gebaeudeStufe(s, anlage) === 1 && s.personal.some((p) => p.rolle === 'coach' && p.disziplin === haupt));
    const liste: Posten[] = zucht ? [
      geraet('schierlampe'),
      bau('stall', stallVoll && gebaeudeStufe(s, 'stall') === 1),
      geraet('skelettspiegel'), geraet('musterlinse'), geraet('messstand'), anlage1, geraet('pigmentprisma'),
      bau('labor', laborNoetig),
      bau('bruthaus', true),
      anlage2,
      geraet('knochenleuchte'), geraet('erbfolgeAbakus'),
      bau('stall', stallVoll && wartend),
      bau('kontor', true),
      geraet('blutprobenkasten'),
    ] : [
      geraet('schierlampe'),
      bau('stall', stallVoll && wartend),
      geraet('messstand'),
      anlage1,
      bau('bruthaus', gebaeudeStufe(s, 'bruthaus') < 2),
      geraet('pigmentprisma'), geraet('skelettspiegel'),
      bau('labor', laborNoetig),
      geraet('musterlinse'),
      bau('sonnenwiese', ruhestaendler(s).length >= 1),
      bau('stall', stallVoll),
      bau('bruthaus', true),
      anlage2,
      geraet('knochenleuchte'), geraet('erbfolgeAbakus'), bau('kontor', true), geraet('blutprobenkasten'),
    ];
    // Höchstens ein Kauf je Halt, in der Reihenfolge der Liste: Was oben steht, wartet nicht auf Billigeres.
    for (const p of liste) {
      if (!p.noetig || p.preis === null) continue;
      if (s.gestuet.geld >= p.preis + reserve(s)) {
        const neu = p.aktion();
        tue(p.art, { gold: -p.preis, text: p.was });
        return neu;
      }
      return s;
    }
    return s;
  }

  /** Teil 3: Ausrüstung, Werkstatt und Werkbank, Rezepte fertigen, eine Expedition zur Zeit. */
  function werkbankUndExpeditionen(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const bekannt = expeditionen(s).filter((x) => x.zustand !== 'gelungen');
    // Händlerware, die eine bekannte Expedition braucht.
    for (const x of bekannt) {
      for (const b of x.braucht.filter((z) => !z.vorhanden)) {
        const g = gegenstandsAngebot(s).find((y) => y.id === b.id && y.grund === null);
        if (!g || s.gestuet.geld - g.preis! < reserve(s)) continue;
        s = kaufeGegenstand(s, g.id);
        tue('ausruestung', { gold: -g.preis!, text: g.id });
      }
    }
    // Werkstatt und Werkbank, sobald es etwas zu fertigen gibt.
    const offen = werkbank(s).rezepte.filter((r) => r.zustand === 'offen');
    if (offen.length > 0 || bekannt.some((x) => x.braucht.some((b) => !b.vorhanden && b.werkbank))) {
      for (const g of ['labor', 'werkbank'] as const) {
        const preis = ausbauPreis(s, g);
        if (g === 'labor' && gebaeudeStufe(s, 'labor') >= 2) continue;
        if (preis === null || pruefeAusbau(s, g) !== null || s.gestuet.geld < preis + reserve(s)) break;
        s = baueAus(s, g);
        tue('ausbau', { gold: -preis, text: `${g} Stufe ${gebaeudeStufe(s, g)}` });
      }
    }
    for (const r of werkbank(s).rezepte.filter((x) => x.zustand === 'offen' && x.grund === null)) {
      const esse = r.esse ? r.esseDrachen.find((d) => d.grund === null)?.drachenId : undefined;
      if (r.esse && !esse) continue;
      if (pruefeFertigen(s, r.id, esse) !== null) continue;
      s = fertige(s, r.id, esse).stand;
      tue('werkbank', { gold: -r.gold, text: r.id, ...(esse ? { drachenId: esse } : {}) });
    }
    // Eine Expedition, wenn niemand unterwegs ist.
    const stamm = stammstarter(s);
    for (const x of expeditionen(s).filter((y) => y.grund === null)) {
      const optionen = x.wochen.flatMap((w) => expeditionsPlanung(s, x.id, w).kandidaten.filter((k) => k.grund === null && k.einschaetzung !== null)
        .map((k) => ({ ...k, w, rang: EINSCHAETZUNG_RANG_EXPEDITION[k.einschaetzung!] * 10 - (stamm.has(k.drachenId) ? 5 : 0) - w })));
      const beste = optionen.sort((a, b) => b.rang - a.rang)[0];
      if (!beste || s.gestuet.geld - x.kosten < reserve(s) / 2) continue;
      s = brecheAuf(s, x.id, beste.drachenId, beste.w);
      tue('expedition', { gold: -x.kosten, text: x.id, drachenId: beste.drachenId });
      break;
    }
    return s;
  }

  /** Zuchtorientiert: höchstens alle zwei Jahre ein Weibchen vom Händler, das sichtbar besser ist als die eigenen. */
  function drachenkauf(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const weibchen = stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && !d.kinderstube);
    const ohneWeibchen = weibchen.length === 0;
    if ((!ohneWeibchen && (!zucht || s.woche - letzterDrachenkauf < 48)) || freieBoxen(s) <= 0) return s;
    const besteEigene = Math.max(0, ...weibchen.map((d) => standardvergleich(s, d.id).standardtreue));
    for (const a of s.markt.angebot) {
      if (a.drache.geschlecht !== 'weiblich' || hauptart(a.drache.artanteile) !== zielart) continue;
      if (alterInWochen(a.drache, s.woche) > 4 * 24) continue;
      const st = vergleicheAussehen(angebotsInfo(s, a.id).aussehen, zielart).standardtreue;
      if (!ohneWeibchen && st < besteEigene + 6) continue;
      if (s.gestuet.geld < a.preis + reserve(s) + 400 || pruefeKauf(s, a.id) !== null) continue;
      s = kaufeDrache(s, a.id);
      letzterDrachenkauf = s.woche;
      tue('drachenkauf', { gold: -a.preis, drachenId: a.id });
      break;
    }
    return s;
  }

  /**
   * Geldnot: Reicht die Truhe nur noch für wenige Wochen, gibt der Spieler ein Tier an einen Halter – zuerst ein
   * Jungtier, sonst einen Erwachsenen, der kein Stammstarter ist (der bindungsorientierte nie Gründer oder
   * Ruheständler, und erst, wenn es wirklich eng wird). Den Händler meidet er: Dort verschwindet das Tier aus der Linie.
   */
  function geldnot(s0: Spielstand, tue: Tue): Spielstand {
    let s = s0;
    const z = s.zeit.zeitraum;
    const jeWoche = z.wochen > 0 ? z.finanzen.ausgaben / z.wochen : 12 * eigeneDrachen(s).length;
    const grenze = (zucht ? 4 : 2.5) * jeWoche;
    if (s.gestuet.geld >= grenze || eigeneDrachen(s).length <= 3) return s;
    const notiz = zuchtnotizbuch(s);
    const schwach = (a: Drache, b: Drache) => guete(s, a, notiz) - guete(s, b, notiz);
    const stamm = stammstarter(s);
    const frei = (d: Drache) => pruefeVermittlung(s, d.id) === null && !stamm.has(d.id);
    const jung = stallDrachen(s).filter((d) => d.herkunft === 'zucht' && ['jungdrache', 'halbstarker'].includes(lebensphase(d, s.woche)) && frei(d)).sort(schwach)[0];
    const erwachsen = stallDrachen(s).filter((d) => d.herkunft !== 'start' && ['adult', 'alt'].includes(lebensphase(d, s.woche)) && frei(d)).sort(schwach)[0];
    const kandidat = jung ?? (zucht || stallDrachen(s).length >= 5 ? erwachsen : undefined);
    if (!kandidat) return s;
    const r = vermittleDrache(s, kandidat.id);
    s = r.stand;
    tue('vermittlung', { gold: r.erloes, drachenId: kandidat.id, text: 'Geldnot' });
    return s;
  }

  return { profil, zug };
}

// ---------------------------------------------------------------- Ein ganzer Lauf

/** Ein Spielerzug und das folgende „Weiter“. */
export interface Schritt {
  /** Der Stand am Halt, bevor der Spieler handelt. */
  readonly amHalt: Spielstand;
  readonly halte: readonly Halt[];
  readonly handlungen: readonly Handlung[];
  /** Der Stand nach dem Zug, vor „Weiter“. */
  readonly nachZug: Spielstand;
  readonly weiter: WeiterErgebnis;
}

export interface LaufOptionen {
  readonly jahre: number;
  readonly gestuetName?: string;
  /** Wird nach jedem Schritt aufgerufen; `true` hält den Lauf am neuen Halt an (vor dem nächsten Zug). */
  readonly schritt?: (x: Schritt) => boolean | void;
}

/**
 * Nur für Proben: Gründer und Start-Ei werden zu Wildtieren einer anderen Art (Geschlecht, Alter, Bindung und
 * Ausbildung bleiben). So lässt sich ein Gestüt dieser Art von Anfang an messen; im Spiel gibt es das noch nicht
 * (Startdrachen-Wahl, Phase 5).
 */
function umsiedeln(s: Spielstand, art: SpielArt, seed: number): Spielstand {
  const z = erzeugeZufall(seed * 104729 + 7);
  const drachen = { ...s.drachen };
  for (const d of Object.values(s.drachen).filter((x) => x.herkunft === 'start')) {
    drachen[d.id] = { ...d, genom: erzeugeGruender(art, z, { id: d.id, geschlecht: d.geschlecht }).genom, artanteile: { [art]: 1 } };
  }
  const eier = Object.fromEntries(Object.entries(s.eier).map(([id, e]) => [id, { ...e, genom: erzeugeGruender(art, z, { id }).genom, artanteile: { [art]: 1 } }]));
  return { ...s, drachen, eier };
}

/** Spielt einen Lauf mit dem simulierten Spieler: am Halt handeln, „Weiter“, bis die Jahre um sind. */
export function spiele(seed: number, profil: Spielerprofil, optionen: LaufOptionen): Spielstand {
  let s = neuesSpiel(seed, { ...(optionen.gestuetName ? { gestuetName: optionen.gestuetName } : {}), ...(profil.gruendung?.(seed) ?? {}) });
  if (profil.zielart && profil.zielart !== 'funkendrache' && !s.szenario) s = umsiedeln(s, profil.zielart, seed);
  const spieler = erzeugeSpieler(profil, seed);
  let halte: readonly Halt[] = haltInfo(s).halte;
  while (s.woche < optionen.jahre * 24) {
    const amHalt = s;
    const z = spieler.zug(s, halte);
    const r = weiter(z.stand);
    const anhalten = optionen.schritt?.({ amHalt, halte, handlungen: z.handlungen, nachZug: z.stand, weiter: r });
    s = r.stand;
    halte = r.halte;
    if (anhalten) break;
  }
  return s;
}
