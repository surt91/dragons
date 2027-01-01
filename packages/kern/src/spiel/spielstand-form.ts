/**
 * Gestalt des gespeicherten Spielstands (Version `SPIELSTAND_VERSION`) als Daten. Das Laden prüft damit nach den
 * Migrationen, ob alles da ist, was der Typ `Spielstand` verspricht: Ein beschädigter Stand oder eine fehlerhafte
 * Migration fällt beim Laden auf, nicht erst Wochen später im Spiel.
 *
 * Die Beschreibung ist an die Typen gebunden (`form.ts`): Wer in `typen.ts` ein Feld ergänzt, bekommt hier einen
 * Typfehler. Neue Felder, die in vorhandenen Ständen fehlen, sind optional (`darfFehlen`) oder brauchen eine Migration
 * (Kern-Regel 5). Kennungen aus Katalogen werden nur als Text geprüft; was mit unbekannten geschieht, steht in
 * `speichern.ts`.
 */
import type { Eltern } from '../abstammung.ts';
import type { Ausschreibung } from './daten/eigenes-fest.ts';
import type { BesuchsWunsch } from './daten/besuch.ts';
import {
  type Felder, type Form, type Mangel, darfFehlen, einer, entweder, geprueftIn, janein, kennung, liste, objekt, oderNull, paar, sowohl, tabelle,
  text, variante, zahl,
} from './form.ts';
import type {
  AhnenEintrag, Angebot, AnerkannterFarbschlag, AtelierAuftrag, AtelierBriefziel, AtelierDekoEintrag, AtelierStand, Aufdeckung, AuftragDreingabe,
  AuftragLohn, AuftragsStand, AuftragWunsch, AussehensWunsch, Ausflugsstand, Ausstellstueck, Begegnung, BesitzFundstueck, Besuch,
  BindungsmomentEintrag, Brief, ChronikEintrag, Deckakt, Deckanfrage, Drache, DrachenTitel, Ehrung, Ei, EiBesonderheit, Eigenheit, EigenesFest,
  EntfallenesVorhaben, Ereignis, Erinnerung, ErlebteExpedition, ErlebteSzene, ExpeditionsStand, Finanzen, Foto, FotoEinstellung, GenutzterTag,
  GespieltesTurnierMatch, GestuetVerweis, GewaehltesVorhaben, Halt, HalterEi, HalterPlatz, HortQuelle, Korridor, KraemerFund, LaufendeExpedition,
  LaufenderAusflug, LebensbuchEintrag, Lehrauftrag, Lieferauftrag, Personal, PersonalFortbildung, Plan, Platzierung, Praegung, Rasterlage,
  RivalenErstbegegnung, RivalenStand, SchauNennung, Spielstand, Start, StartErgebnis, SzenarioAusgang, SzenarioStand, TrophaeenzimmerStand,
  TurnierErgebnis, TurnierMatch, TurnierStand, TurnierTeilnehmer, TurnierVerlaufEintrag, Vorlieben, Wappen, WerkbankStand, Zeitraum,
  ZeitraumEreignis, Zeitstand, Zertifikat, Zuwendungsstand,
} from './typen.ts';

const GENOM = 'speichern.ts (pruefeGenom)';

// ---------------------------------------------------------------- Gemeinsames

const liga = kennung<Ehrung['liga']>();
const disziplin = kennung<Ehrung['disziplin']>();
const geschlecht = einer('maennlich', 'weiblich');
const wahr = einer(true);
const seite = einer(0, 1);
const fuehrung = einer('selbst', 'personal');
const texte = liste(text);
const artanteile = tabelle<Drache['artanteile']>(zahl);
const korridor = objekt<Korridor>({ min: zahl, max: zahl });
const gestuetVerweis: Form<GestuetVerweis> = entweder(
  objekt<Extract<GestuetVerweis, { rivale: unknown }>>({ rivale: kennung() }),
  objekt<Extract<GestuetVerweis, { gestuetName: unknown }>>({ gestuetName: text }),
);
/** Die Felder, die ein Eintrag neben dem Verweis auf sein Gestüt hat. */
type OhneVerweis<T extends GestuetVerweis> = Omit<T, 'rivale' | 'gestuetName'>;
const mitVerweis = <T extends GestuetVerweis>(felder: Felder<OhneVerweis<T>>): Form<T> => sowohl(gestuetVerweis, objekt(felder)) as Form<unknown> as Form<T>;

const drachenTitel = variante<DrachenTitel, 'art'>('art', {
  sieger: { festtag: entweder(zahl, einer('eigen')), liga, disziplin, rennklasse: oderNull(kennung()) },
  meister: { liga, disziplin },
  champion: { disziplin },
});

// ---------------------------------------------------------------- Drachen und Eier

const aufdeckung = objekt<Aufdeckung>({ woche: zahl, quelle: kennung() });
const besonderheit = objekt<EiBesonderheit>({ art: einer('mutation', 'hybrid'), locus: text, allel: text, name: text, text });

const hort = variante<HortQuelle, 'art'>('art', { andenken: { id: kennung() }, fundstueck: { id: kennung() }, gluecksbringer: { id: kennung() } });

const lebensbuch = objekt<LebensbuchEintrag>({
  woche: zahl, art: kennung(), text, bezug: darfFehlen(text), bild: darfFehlen(text), hort: darfFehlen(hort),
});

const drache = objekt<Drache>({
  id: text,
  gekauft: darfFehlen(objekt<NonNullable<Drache['gekauft']>>({ woche: zahl, preis: zahl })),
  hoechsterloes: darfFehlen(zahl),
  name: text,
  rufname: text,
  benannt: janein,
  kennzeichen: text,
  genom: geprueftIn(GENOM),
  geschlecht,
  umgekehrt: janein,
  musterSeed: zahl,
  artanteile,
  geschluepft: zahl,
  mutter: oderNull(text),
  vater: oderNull(text),
  status: einer('stall', 'ruhestand', 'halter', 'verkauft', 'verabschiedet', 'fremd'),
  herkunft: einer('start', 'zucht', 'markt'),
  zertifikate: liste(variante<Zertifikat, 'typ'>('typ', { frei: { krankheit: kennung() }, reinerbig: { locus: text, allel: text } })),
  entwicklung: tabelle(zahl),
  glanz: zahl,
  endgroesse: zahl,
  bindung: zahl,
  stimmung: einer('missmutig', 'ruhig', 'zufrieden', 'uebermuetig'),
  erschoepfung: zahl,
  uebergewicht: zahl,
  praesentation: zahl,
  erfahrung: tabelle(zahl),
  eigenheiten: liste(objekt<Eigenheit>({ id: kennung(), aufgedeckt: oderNull(aufdeckung) })),
  vorlieben: objekt<Vorlieben>({
    lieblingsfutter: kennung(), abneigung: kennung(), beschaeftigung: kennung(),
    aufgedeckt: objekt<Vorlieben['aufgedeckt']>({
      lieblingsfutter: oderNull(aufdeckung), abneigung: oderNull(aufdeckung), beschaeftigung: oderNull(aufdeckung),
    }),
  }),
  praegung: objekt<Praegung>({ zuwendung: zahl, abwechslung: zahl, futter: tabelle(zahl) }),
  lebensbuch: liste(lebensbuch),
  planId: oderNull(text),
  training: kennung(),
  fruchtbarkeitsFaktor: zahl,
  ausRitual: darfFehlen(janein),
  beiname: darfFehlen(kennung()),
  beinamen: darfFehlen(liste(kennung())),
  letzteVerpaarung: oderNull(zahl),
  letztesGelege: oderNull(zahl),
  titel: liste(drachenTitel),
  beiHalter: darfFehlen(objekt<HalterPlatz>({ id: text, seit: zahl, weg: einer('ei', 'vermittelt') })),
  kinderstube: darfFehlen(janein),
  befund: darfFehlen(liste(kennung())),
  besonderheit: darfFehlen(besonderheit),
  deckkatalog: darfFehlen(text),
  herkunftGestuet: darfFehlen(gestuetVerweis),
  techniken: darfFehlen(tabelle(zahl)),
  bindungsmomente: darfFehlen(liste(objekt<BindungsmomentEintrag>({ stufe: einer('verbunden', 'seelenband'), woche: zahl, briefId: oderNull(text) }))),
  ehrengast: darfFehlen(zahl),
  gluecksbringer: darfFehlen(liste(kennung())),
  blessur: darfFehlen(objekt<NonNullable<Drache['blessur']>>({ seit: zahl, bis: zahl, versorgt: darfFehlen(janein) })),
});

const ei = objekt<Ei>({
  id: text,
  genom: geprueftIn(GENOM),
  musterSeed: zahl,
  mutter: text,
  vater: text,
  artanteile,
  gelegt: zahl,
  zustand: einer('gelagert', 'nest'),
  brutBeginn: oderNull(zahl),
  schlupfWoche: oderNull(zahl),
  brutmodus: oderNull(kennung()),
  vitalitaet: zahl,
  fruchtbarkeitsFaktor: zahl,
  ausRitual: darfFehlen(janein),
  schlupfSicher: darfFehlen(janein),
  besonderheit: darfFehlen(besonderheit),
});

const personal = objekt<Personal>({
  id: text,
  name: text,
  rolle: einer('coach', 'wissenschaftler'),
  disziplin: darfFehlen(kennung()),
  fach: darfFehlen(kennung()),
  stufe: zahl,
  gehalt: zahl,
  lehrauftrag: darfFehlen(objekt<Lehrauftrag>({ drachenId: text, technikId: text, seit: zahl })),
  erfahrung: darfFehlen(zahl),
  fortbildung: darfFehlen(objekt<PersonalFortbildung>({ seit: zahl, bisWoche: zahl })),
});

// ---------------------------------------------------------------- Wettbewerb

const turnierrunde = einer('viertelfinale', 'halbfinale', 'finale');
const teilnehmer = mitVerweis<TurnierTeilnehmer>({ setzplatz: zahl, eigen: darfFehlen(wahr), name: text, art: kennung() });
const lpPaar = paar(zahl);

const turnierStand = objekt<TurnierStand>({
  teilnehmer: liste(teilnehmer),
  runde: turnierrunde,
  spiele: liste(objekt<TurnierMatch>({
    runde: turnierrunde, paarung: zahl, teilnehmer: paar(zahl), sieger: darfFehlen(seite), lp: darfFehlen(lpPaar), lpMax: darfFehlen(lpPaar),
    dauer: darfFehlen(zahl),
  })),
  verlauf: liste(objekt<TurnierVerlaufEintrag>({
    runde: turnierrunde, gegner: zahl, lp: objekt<TurnierVerlaufEintrag['lp']>({ eigen: zahl, gegner: zahl, eigenMax: zahl, gegnerMax: zahl }),
    dauer: darfFehlen(zahl), p: zahl, wertung: zahl, gegnerWertung: zahl,
  })),
});

const turnierErgebnis = objekt<TurnierErgebnis>({
  teilnehmer: liste(teilnehmer),
  spiele: liste(objekt<GespieltesTurnierMatch>({
    runde: turnierrunde, paarung: zahl, teilnehmer: paar(zahl), sieger: seite, lp: lpPaar, lpMax: lpPaar, dauer: darfFehlen(zahl),
  })),
  ausgeschiedenIn: darfFehlen(turnierrunde),
});

const start = objekt<Start>({
  id: text,
  veranstaltungId: text,
  drachenId: text,
  woche: zahl,
  schau: darfFehlen(objekt<SchauNennung>({ basiswert: zahl, korridor, rauschen: zahl })),
  gestundet: darfFehlen(zahl),
  fuehrung,
  festtag: text,
  turnier: darfFehlen(turnierStand),
  angetreten: darfFehlen(wahr),
});

const platzierung = mitVerweis<Platzierung>({
  name: text, ergebnis: zahl, eigen: janein, gast: darfFehlen(janein), art: darfFehlen(kennung()), drachenId: darfFehlen(text),
  platz: darfFehlen(zahl),
});

type ArchivierterRivale = NonNullable<StartErgebnis['archivierteRivalen']>[number];
type Zweikampf = NonNullable<StartErgebnis['zweikampf']>;
type Ligakampf = NonNullable<StartErgebnis['ligakampf']>;

const startErgebnis = objekt<StartErgebnis>({
  startId: text,
  veranstaltungId: text,
  veranstaltung: text,
  liga,
  disziplin,
  festtag: text,
  meisterschaft: janein,
  fuehrung,
  drachenId: text,
  woche: zahl,
  p: zahl,
  quelleP: einer('spieler', 'assistenz', 'coach', 'aufgegeben'),
  ergebnis: zahl,
  basiswert: darfFehlen(zahl),
  korridor: darfFehlen(korridor),
  platzMittel: darfFehlen(zahl),
  platz: darfFehlen(zahl),
  teilnehmer: zahl,
  rangliste: liste(platzierung),
  archivierteRivalen: darfFehlen(liste(objekt<ArchivierterRivale>({ rivale: kennung(), name: text, art: darfFehlen(kennung()), platz: zahl }))),
  preisgeld: zahl,
  rufAenderung: zahl,
  rufGedeckelt: darfFehlen(janein),
  rufAmFesttagVergeben: darfFehlen(janein),
  erfahrung: zahl,
  neueStufe: darfFehlen(zahl),
  einbehalten: darfFehlen(zahl),
  blessurBis: darfFehlen(zahl),
  zweikampf: darfFehlen(objekt<Zweikampf>({
    gegnerErgebnis: zahl, baender: darfFehlen(objekt<NonNullable<Zweikampf['baender']>>({ eigen: zahl, gegner: zahl })),
  })),
  ligakampf: darfFehlen(objekt<Ligakampf>({
    gegner: objekt<Ligakampf['gegner']>({ rivale: kennung(), name: text, art: kennung(), aushaengeschild: janein }),
    ausgang: einer('sieg', 'unentschieden', 'niederlage'),
  })),
  turnier: darfFehlen(turnierErgebnis),
});

const wettbewerb = objekt<Spielstand['wettbewerb']>({
  offeneStarts: liste(start),
  ergebnisse: liste(startErgebnis),
  begegnungen: tabelle(mitVerweis<Begegnung>({
    liga, disziplin, woche: zahl, veranstaltungId: text, veranstaltung: text, drache: text, art: kennung(), platz: zahl, teilnehmer: zahl,
    ergebnis: zahl, unserPlatz: zahl,
  })),
  ehrungen: liste(objekt<Ehrung>({ jahr: zahl, liga, disziplin, rang: zahl, punkte: zahl, preisgeld: zahl, ruf: zahl, rufGedeckelt: darfFehlen(janein) })),
});

// ---------------------------------------------------------------- Zeit, Zuwendung, Ausflüge

const zuwendung = objekt<Zuwendungsstand>({
  vorhaben: oderNull(objekt<GewaehltesVorhaben>({ id: kennung(), saison: text, ziel: oderNull(text), woche: zahl })),
  entfallen: oderNull(objekt<EntfallenesVorhaben>({ id: kennung(), ziel: text, grund: text, woche: zahl })),
  tage: objekt<Zuwendungsstand['tage']>({
    saison: text, genutzt: liste(objekt<GenutzterTag>({ art: einer('ausflug', 'technik'), ziel: text, woche: zahl, text })),
  }),
  ausflug: oderNull(objekt<LaufenderAusflug>({
    drachenId: text, ziel: text, szene: text, woche: zahl, folge: darfFehlen(wahr), probeBegonnen: darfFehlen(einer(0, 1, 2, 3)),
  })),
  szenen: texte,
  stimmung: tabelle(zahl),
});

const zeit = objekt<Zeitstand>({
  gesehen: tabelle(zahl),
  halte: liste(objekt<Halt>({
    art: kennung(), text, schluessel: text, ort: kennung(), entscheidung: janein, dringend: janein, drachenId: darfFehlen(text),
    eiId: darfFehlen(text), festtagId: darfFehlen(text), briefId: darfFehlen(text), rivaleId: darfFehlen(kennung()),
  })),
  zeitraum: objekt<Zeitraum>({
    von: zahl,
    wochen: zahl,
    ereignisse: liste(objekt<ZeitraumEreignis>({ art: kennung<Ereignis['art']>(), text, drachenId: darfFehlen(text), eiId: darfFehlen(text), woche: zahl })),
    finanzen: objekt<Finanzen>({
      futter: zahl, unterhalt: zahl, personal: zahl, notunterbringung: zahl, verbandsgebuehr: zahl, ausgaben: zahl, kontostand: zahl,
    }),
  }),
});

const ausfluege = objekt<Ausflugsstand>({
  erlebt: tabelle(objekt<ErlebteSzene>({
    anzahl: zahl, ersteWoche: zahl, ersterDrache: text, gewaehlt: liste(zahl), abgeschlossen: darfFehlen(zahl),
  })),
  geruechte: liste(kennung()),
  gegenstaende: liste(kennung()),
  gelesen: darfFehlen(tabelle(text)),
});

const expeditionen = objekt<ExpeditionsStand>({
  unterwegs: liste(objekt<LaufendeExpedition>({ expedition: text, drachenId: text, aufbruch: zahl, wochen: zahl, antwort: darfFehlen(einer('zeit', 'wagnis')) })),
  erlebt: tabelle(objekt<ErlebteExpedition>({
    versuche: zahl, ersteWoche: zahl, ersterDrache: text, gelungen: darfFehlen(zahl), erstmalsGelungen: darfFehlen(zahl),
    guete: darfFehlen(einer('knapp', 'gelungen', 'glaenzend')), zuletzt: darfFehlen(zahl),
  })),
  gluecksbringer: darfFehlen(liste(kennung())),
});

// ---------------------------------------------------------------- Trophäenzimmer

const lage = objekt<Rasterlage>({ spalte: zahl, zeile: zahl });
const ausstellstueck = variante<Ausstellstueck, 'art'>('art', { trophaee: { schluessel: text }, fundstueck: { id: kennung() } });
type Moment = Extract<Erinnerung, { art: 'moment' }>;
type Zuchterfolg = Extract<Erinnerung, { art: 'zuchterfolg' }>;
type Ausflugsbild = Extract<Moment, { herkunft: 'ausflug' }>;
/** Erinnerungen, deren Felder allein aus `art` folgen; `moment` und `zuchterfolg` unterscheiden noch einmal. */
const schlichteErinnerung = variante<Exclude<Erinnerung, Moment | Zuchterfolg>, 'art'>('art', {
  bildnis: { drachenId: text },
  schleife: { startId: text },
  brief: { briefId: text },
  jahresbild: { jahr: zahl },
});
const erinnerung: Form<Erinnerung> = entweder(
  entweder(
    variante<Moment, 'herkunft'>('herkunft', {
      bindung: { art: einer('moment'), drachenId: text, stufe: einer('verbunden', 'seelenband') },
      ausflug: { art: einer('moment'), drachenId: text, woche: zahl, szene: text, bild: darfFehlen<NonNullable<Ausflugsbild['bild']>>(text) },
    }),
    variante<Zuchterfolg, 'erfolg'>('erfolg', {
      farbschlag: { art: einer('zuchterfolg'), farbschlagId: text },
      ahnentafel: { art: einer('zuchterfolg') },
    }),
  ),
  schlichteErinnerung,
);

type Podest = TrophaeenzimmerStand['ehrenplaetze'][number];
type Rahmen = TrophaeenzimmerStand['rahmen'][number];
type Pokal = NonNullable<TrophaeenzimmerStand['pokalschrank']>[number];

const podest = objekt<Podest>({ platz: zahl, stueck: ausstellstueck });
const trophaeenzimmer = objekt<TrophaeenzimmerStand>({
  fundstuecke: liste(objekt<BesitzFundstueck>({ id: kennung(), woche: zahl, drachenId: text })),
  pokalschrank: oderNull(liste(objekt<Pokal>({ stueck: text, lage }))),
  vitrine: liste(objekt<TrophaeenzimmerStand['vitrine'][number]>({ stueck: kennung(), lage })),
  ehrenplaetze: liste(podest),
  wandplaetze: liste(podest),
  rahmen: liste(objekt<Rahmen>({ platz: zahl, erinnerung })),
  gedenktafeln: texte,
  briefe: texte,
  gemalt: liste(erinnerung),
});

// ---------------------------------------------------------------- Post, Aufträge, Besuch

const atelierBrief = variante<AtelierBriefziel, 'art'>('art', {
  entwuerfe: { raum: kennung(), ansicht: text }, ohneEntwurf: { raum: kennung(), ansicht: text }, portraet: {},
});

const brief = objekt<Brief>({
  id: text,
  woche: zahl,
  absender: text,
  betreff: text,
  ton: einer('amtlich', 'alltag'),
  text,
  folgen: darfFehlen(texte),
  art: kennung(),
  gelesen: janein,
  drachenId: darfFehlen(text),
  veranstaltungId: darfFehlen(text),
  festtagId: darfFehlen(text),
  eiId: darfFehlen(text),
  halterId: darfFehlen(text),
  rivale: darfFehlen(objekt<NonNullable<Brief['rivale']>>({ id: kennung(), anlass: kennung(), fassung: zahl })),
  auftragId: darfFehlen(text),
  deckanfrageId: darfFehlen(text),
  atelier: darfFehlen(atelierBrief),
  aufnahmen: darfFehlen(texte),
});

const aussehensWunsch = variante<AussehensWunsch, 'art'>('art', {
  farbe: { wert: kennung() }, muster: { wert: kennung() }, horn: { wert: kennung() }, ruecken: { wert: kennung() }, schwanz: { wert: kennung() },
  schillern: {},
});
const auftragWunsch: Form<AuftragWunsch> = entweder(
  variante<Extract<AuftragWunsch, { art: 'geschlecht' }>, 'art'>('art', { geschlecht: { wert: geschlecht } }),
  aussehensWunsch,
);

const auftraege = objekt<AuftragsStand>({
  lieferauftraege: liste(objekt<Lieferauftrag>({
    id: text, briefId: text, kunde: text, ort: text, drachenArt: oderNull(kennung()), wuensche: liste(auftragWunsch),
    lohn: objekt<AuftragLohn>({
      gold: zahl,
      ruf: zahl,
      dreingabe: darfFehlen(variante<AuftragDreingabe, 'art'>('art', {
        andenken: { fundstueck: kennung() }, ei: { spielArt: kennung() }, deckrecht: {}, gegenstand: { gegenstand: kennung() },
      })),
    }),
    gestelltWoche: zahl, angebotBisWoche: zahl, fristWoche: zahl,
    status: einer('offen', 'angenommen', 'erfuellt', 'abgelehnt', 'abgelaufen'),
    gelieferterDrache: darfFehlen(text),
  })),
  deckanfragen: liste(objekt<Deckanfrage>({
    id: text, briefId: text, anfrager: text, gestuet: text, drachenId: text, gebuehr: zahl, gestelltWoche: zahl, angebotBisWoche: zahl,
    zurueckWoche: darfFehlen(zahl), status: einer('offen', 'unterwegs', 'erfuellt', 'abgelehnt', 'abgelaufen'),
  })),
  deckrechte: zahl,
  naechsteId: zahl,
  letzterAuftragWoche: zahl,
  letzteDeckanfrageWoche: zahl,
  ersterErfuellt: darfFehlen(zahl),
});

const besuch = objekt<Besuch>({
  gast: kennung(),
  wunsch: variante<BesuchsWunsch, 'art'>('art', {
    farbe: { wert: kennung() }, muster: { wert: kennung() }, schillern: {}, drachenart: { wert: kennung() }, wesen: { wert: kennung() }, jungtier: {},
    sieger: {},
  }),
  brief: darfFehlen(zahl),
  woche: zahl,
  ausgang: variante<Besuch['ausgang'], 'art'>('art', { offen: {}, abgesagt: {}, gezeigt: { drachenId: text } }),
});

const erstbegegnung = objekt<RivalenErstbegegnung>({
  rivale: kennung(), anlass: kennung(), woche: zahl, veranstaltungId: darfFehlen(text), drache: darfFehlen(text), unser: darfFehlen(text),
});

const dekoEintrag = objekt<AtelierDekoEintrag>({ stufe: zahl, beschreibung: text });

// ---------------------------------------------------------------- Fotos

const foto = objekt<Foto>({
  id: text,
  woche: zahl,
  drachenId: text,
  ort: kennung(),
  einstellung: objekt<FotoEinstellung>({
    pose: kennung(),
    t: zahl,
    regler: tabelle(zahl),
    augen: kennung(),
    format: kennung(),
    platz: objekt<FotoEinstellung['platz']>({ x: zahl, hoehe: zahl, groesse: zahl, gespiegelt: janein }),
    kamera: objekt<FotoEinstellung['kamera']>({ zoom: zahl, x: zahl, y: zahl }),
  }),
});

// ---------------------------------------------------------------- Der ganze Stand

const spielstand = objekt<Spielstand>({
  version: zahl,
  zufall: objekt<Spielstand['zufall']>({ seed: zahl, zaehler: zahl }),
  woche: zahl,
  gestuet: objekt<Spielstand['gestuet']>({
    name: text, kuerzel: text, geld: zahl, ruf: zahl, goennerHilfen: zahl, zuechter: darfFehlen(text),
    wappen: objekt<Wappen>({ feld: kennung(), figur: kennung(), symbol: kennung() }),
  }),
  gebaeude: tabelle(zahl),
  drachen: tabelle(drache),
  eier: tabelle(ei),
  stammbaum: tabelle(objekt<Eltern>({ mutter: oderNull(text), vater: oderNull(text) })),
  bruthaus: objekt<Spielstand['bruthaus']>({ modus: kennung() }),
  plaene: tabelle(objekt<Plan>({ id: text, name: text, futter: tabelle(zahl) })),
  standardPlaene: objekt<Spielstand['standardPlaene']>({ schluepfling: text, jungdrache: text, halbstarker: text, adult: text, alt: text }),
  personal: liste(personal),
  geraete: liste(kennung()),
  markt: objekt<Spielstand['markt']>({
    angebot: liste(objekt<Angebot>({ id: text, drache, preis: zahl, quelle: einer('wildfang', 'zuechter') })),
    saettigung: tabelle(zahl),
    aufgefrischt: zahl,
  }),
  wettbewerb,
  zuwendung,
  zeit,
  ausfluege,
  trophaeenzimmer,
  pinnwand: objekt<Spielstand['pinnwand']>({ gesehen: tabelle(text) }),
  werkbank: objekt<WerkbankStand>({
    gefertigt: tabelle(objekt<WerkbankStand['gefertigt'][string]>({ woche: zahl, drachenId: darfFehlen(text) })),
  }),
  expeditionen,
  rivalen: objekt<RivalenStand>({
    begegnet: tabelle(erstbegegnung), verhaeltnis: darfFehlen(tabelle(zahl)), tausch: darfFehlen(tabelle(zahl)),
  }),
  eigenesFest: darfFehlen(objekt<EigenesFest>({
    stufe: kennung<Ausschreibung['stufe']>(), art: kennung<Ausschreibung['art']>(), gaeste: liste(kennung()), woche: zahl,
  })),
  besuch: darfFehlen(besuch),
  kraemer: darfFehlen(liste(objekt<KraemerFund>({ woche: zahl, gefunden: zahl, verkauft: zahl }))),
  auftraege,
  wunschziele: darfFehlen(liste(aussehensWunsch)),
  chronik: darfFehlen(liste(objekt<ChronikEintrag>({ jahr: zahl, geburten: zahl, beiHaltern: zahl, abgegeben: zahl, ruf: zahl, gold: zahl }))),
  atelier: objekt<AtelierStand>({
    deko: tabelle(dekoEintrag),
    auftrag: darfFehlen(objekt<AtelierAuftrag>({ raum: kennung(), ansicht: text, beschreibung: text, bezahlt: zahl, vorher: oderNull(dekoEintrag) })),
  }),
  post: liste(brief),
  ahnengalerie: liste(objekt<AhnenEintrag>({
    drachenId: text, name: text, geschluepft: zahl, verabschiedet: zahl, titel: liste(drachenTitel), siege: zahl,
    rahmen: einer('holz', 'silber', 'gold'),
  })),
  zucht: objekt<Spielstand['zucht']>({
    halterEier: liste(objekt<HalterEi>({ ei, halter: text, abgegeben: zahl, schlupfWoche: zahl, befund: liste(kennung()) })),
    zuchtbuch: texte,
    deckakte: liste(objekt<Deckakt>({ woche: zahl, mutter: text, vater: text, art: einer('rueckdeckung', 'deckrued'), gebuehr: zahl })),
    farbschlaege: liste(objekt<AnerkannterFarbschlag>({
      id: text, name: text, art: kennung(), locus: text, allel: text, auspraegung: text, woche: zahl, tiere: texte,
    })),
  }),
  einstellungen: objekt<Spielstand['einstellungen']>({ assistenzmodus: janein, ohneAbschied: darfFehlen(janein) }),
  schwierigkeit: kennung(),
  gruendung: objekt<Spielstand['gruendung']>({ weg: kennung() }),
  szenario: darfFehlen(objekt<SzenarioStand>({
    id: kennung(),
    ausgang: darfFehlen(variante<SzenarioAusgang, 'art'>('art', { geschafft: { woche: zahl, drachenId: text }, verfehlt: { woche: zahl } })),
  })),
  fotos: darfFehlen(liste(foto)),
  naechsteNummer: zahl,
});

/** Der erste Mangel an der Gestalt eines rohen Stands in heutiger Version, oder `null`. */
export function formMangel(roh: unknown): Mangel | null {
  return spielstand.pruefe(roh);
}
