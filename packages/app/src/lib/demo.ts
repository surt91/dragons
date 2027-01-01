/**
 * Vorführstände für Aufnahmen, Tests und das Ausprobieren der Räume (`?demo=…`), deterministisch aus dem Kern
 * gebaut – mit der Schleife „Plan der Jahreszeit → Weiter → Halt“. Sie werden nie gespeichert.
 *
 * - `start`: neues Spiel (Paar und Ei, Lehrgen), Halt „Jahreszeit“ mit dem Vorschlag für den Plan
 * - `schlupf`: zwei Wochen später – der erste Schlüpfling liegt unbenannt im Nest
 * - `kinderstube`: zwei Wochen nach dem Schlupf – das benannte Jungtier wächst in der Kinderstube auf
 * - `ausgebaut`: gut ein halbes Jahr später – ausgebaute Gebäude, alle Geräte, Personal, Händlerkauf, Festtage mit
 *   Pokalen (je ein Start selbst geführt, die anderen vom Personal), ein neues Gelege (ein Ei im Nest, eines in der
 *   Eierkiste), ungelesene Post; es ist Festtag, ein selbst geführter Start ist genannt und wartet aufs Minispiel
 * - `erwachsen`: das Jungtier der Kinderstube ist erwachsen – die Entscheidung (behalten, vermitteln, verkaufen) steht an
 * - `zucht`: knapp zwei Jahre Zucht (Jahr 2, Woche 21): alles ausgebaut, alle acht Geräte, Gelege mit Deckrüden,
 *   Rückdeckung und eigenen Männchen, Eier zu Hause und bei Haltern, ein Zuchtbuch mit Einträgen, behaltene Töchter und
 *   vermittelte Söhne,
 *   ein frischer, ungelesener Schlupfbrief und ein neues Gelege mit mehreren Eiern in der Eierkiste (Vergleich am Ei)
 * - `jungtiere`: der Stand `zucht`, dessen neues Gelege im Brutgewölbe ausgebrütet wurde – beide Jungtiere wachsen
 *   zugleich in der Kinderstube auf (zwei Plätze ab Bruthaus-Stufe 3)
 * - `lindwurm`: der Stand `zucht` vier Wochen weiter (ADR 0017): eine Lindwurm-Stute vom Händler im Stall, ein neuer
 *   Lindwurm im Händlerangebot, Kriechwyvern aus Wyvern × Lindwurm-Deckrüde (Schlüpfling in der Kinderstube, Geschwister
 *   bei Haltern), ein Lindwurm-Ei in der Eierkiste; am letzten Festtag lief die Stute das Dorf-Bodenrennen gegen
 *   Vierbeiner der Rivalen (Lindwurm-Gäste erst ab der Regionalliga, ADR 0044), heute ist sie wieder für das Bodenrennen genannt und tritt selbst an
 * - `zielschiessen`: der Stand `ausgebaut` bis zum übernächsten Festtag (ADR 0018): Schießmeister Konrad ist angestellt,
 *   am nächsten Festtag schoss ein Drache selbst geführt im Dorfschießen (Pokal, Jahreswertung, Ergebnis), heute ist er
 *   wieder im Zielschießen genannt und tritt selbst an
 * - `schiessmeisterschaft`: der Stand `zielschiessen` weiter bis zur Meisterschaft im Zielschießen (ADR 0043): Ein Drache
 *   ist in der Dorfliga genannt und tritt selbst an (Zwischenwertungen und Scheibenduell)
 * - `schaumeisterschaft`: ebenso der Stand `ausgebaut` weiter bis zur Schaumeisterschaft (Vorrunde und Finalring)
 * - `rennmeisterschaft`: ebenso der Stand `lindwurm` weiter bis zur Rennmeisterschaft (ganzes Feld im Bild)
 * - `trainingsplatz`: der Stand `ausgebaut` mit Trainingsplatz (ADR 0022): Präsentationsring Stufe 1, Großer
 *   Flugparcours (Stufe 2), Schießstand nicht gebaut; Flugjockey Wendel hat einem Drachen eine Meistertechnik gelehrt
 *   (gelernt) und lehrt gerade einem zweiten die nächste (laufender Lehrauftrag)
 * - `trophaeenzimmer`: der Stand `ausgebaut` (Kontor Stufe 2) mit eingerichtetem Trophäenzimmer (ADR 0023, 0026):
 *   Trophäen beider Größen (dazu ein Meistertitel und zwei Stücke der Königlichen Liga als nachgetragene Ergebnisse),
 *   selbst eingeräumt: ein großes Stück auf Ehrenplatz 1, eines im obersten Fach, Ehrenplatz 2 frei, ein großes und ein
 *   kleines Stück in der Truhe; alle besonderen Fundstücke des Katalogs (alle vier Seltenheiten, gefunden von Drachen
 *   des Gestüts; nachgetragen), der Kompass in der Vitrine, die übrigen in der Truhe; an der Wand ein Bildnis, eine erste
 *   Schleife und die gewidmete Gedenktafel eines verstorbenen Drachen (der Abschied ist nachgetragen), die übrigen
 *   Rahmenplätze frei, weitere Erinnerungen im Schubladenschrank
 * - `abenteuer`: der Stand `ausgebaut` mit Schatzsuchen (ADR 0024), alles über Ausflüge und Käufe gespielt, nur die
 *   Gerüchte sind nachgetragen: Die Köhlerin ist abgeschlossen (Holzdrache in der Truhe des Trophäenzimmers), der Helm
 *   des Drachenreiters mitten im Verlauf (Burgkeller erlebt, Plan der Burg gefunden, dazu das Gerücht vom Burggraben –
 *   der nächste Ausflug zu den Ruinen führt zur Grabung mit „Karte lesen“), das Wrack nur als Gerücht (das Seil fehlt);
 *   am Bergsee ein gewöhnlicher Ausflug. Spaten und Laterne sind gekauft, Seil und Proviant nicht. Mindestens zwei
 *   besondere Tage sind übrig, die Seiten des Abenteuerbuchs ungelesen
 * - `expedition`: der Stand `ausgebaut` mit Werkbank und Expeditionen (ADR 0025), gespielt bis auf das Gerücht vom Wrack:
 *   Werkstatt im Labor und Werkbank gebaut, Seil, Proviant und Laterne gekauft; der stärkste Drache war im Wrack und an den
 *   Nordklippen (gelungen: zerbrochener Schlüssel, roher Granat, Gerücht von den Kristallhöhlen), der Schlüssel ist an
 *   der Esse geschmiedet, die eiserne Truhe in den Ruinen geöffnet (Messingrohr, Gerücht vom Himmelsgletscher), bei den
 *   Pilzen im Wald hat er das vierblättrige Kleeblatt gefunden (die Szene ist nachgetragen; in der Planung des
 *   Himmelsgletschers steht er dadurch besser da als die anderen); der Granat
 *   wartet auf die Esse (Rezept fertigbar). Ein zweiter Drache ist seit einer Woche zu den Kristallhöhlen unterwegs (drei
 *   Wochen, der Brief kommt nächste Woche, zugleich mit einem Festtag; der Stand wählt einen, mit dem es gelingt). Der
 *   Himmelsgletscher ist planbar,
 *   aber ohne Fernrohr gesperrt: Es entsteht an der Werkbank aus der Linse der Kristallhöhlen und dem Messingrohr
 * - `proben`: der Stand `ausgebaut` vor den Proben der Schatzsuchen (ADR 0024): die Gerüchte vom Helm des Drachenreiters
 *   (mit dem Hinweis vom Burggraben) und von der Krone der Nebelinseln (nachgetragen), Laterne und Proviant gekauft,
 *   noch kein Spaten; drei besondere Tage übrig. Ein Ausflug zu den Ruinen führt zur Probe „Ranken wegbrennen“, einer
 *   zum Wolkenkamm (im Flug) zu „Durch die Schlucht“; für Aufnahmen beginnt `?ausflug=D1:ruinen` den Ausflug gleich beim
 *   Laden (spiel.svelte.ts). Der Durchspieltest spielt von hier die Schatzsuche des Drachenreiters zu Ende
 * - `horn`: der Stand `ausgebaut` vor dem Horn-Abenteuer (ADR 0032): das Gerücht vom uralten Wilddrachen ist nachgetragen,
 *   Proviant gekauft, drei besondere Tage übrig; die erwachsenen Flugdrachen `D2` (Moosschwinge) und `D3` (Funkel) sind
 *   verbunden und können direkt zum Wolkenkamm aufbrechen (mit `D3` zeigen Station 3 und 4 geöffnete Wahlen)
 * - `rivalen`: der Stand `ausgebaut`, mit Festtagen (die Drachen starten möglichst gegen ein Aushängeschild) weitergespielt bis zum ersten Festtag des zweiten Jahres, an dem
 *   ein Brief eines Rivalen in der Post liegt (ADR 0027): Bilanzen mit mehreren Begegnungen, das Aushängeschild von
 *   Haus Ammerland im letzten Jahr (mit Nachfolger), heute ist Festtag und ein selbst geführter Start wartet; die Briefe
 *   der Rivalen sind ungelesen, die übrige Post gelesen
 * - `kampf`: der Stand `ausgebaut` mit Kampfring Stufe 2 und Arenameister Bruno (ADR 0028): Ein Glutdrache hat bei ihm
 *   das Ruhige Auge gelernt und den Rammstoß geübt. Eine laufende Saison der Dorfliga der Kampfliga (ADR 0033): einige
 *   Spieltage gekämpft, mal gut, mal schwach geführt (das Gestüt steht eher im Mittelfeld); heute ist Festtag, der Gegner
 *   laut Plan ist ein Rivale mit Züchter und Aushängeschild, und der Glutdrache ist im Ligakampf genannt und tritt selbst an. Ein anderer Drache hat eine Blessur und wird geschont (die
 *   Blessur ist nachgetragen, gezogen wird sie nur selten)
 * - `himmelsdrache`: der Stand `zucht` mit dem Ruf der seltenen Art (ADR 0029; der Ruf ist nachgetragen), so lange
 *   weitergespielt, bis eine erwachsene Himmelsdrachen-Stute und ein junger Himmelsdrache vom Händler im Stall stehen;
 *   die Stute hat mit dem Himmelsdrachen-Rüden des Deckkatalogs ein Ei gelegt, das im Nest liegt. Bei der Händlerin
 *   steht ein weiterer Himmelsdrache; am Festtag ist die Stute für das Flugrennen genannt und tritt selbst an
 * - `wildfang`: der Stand `ausgebaut` mit Wildfang-Reisen (ADR 0051; nachgetragen: die wilden Weiden sind gelungen,
 *   Ausrüstung, Ruf, Gold und ein fertig trainierter Begleiter). Ein Glutdrache aus den Glutklüften steht im Stall, die
 *   Region ruht; die anderen Reisen sind frei
 * - `kontor`: der Stand `rivalen` mit voller Pinnwand und Aktenschrank (ADR 0030): Zeitungsausschnitte über Rivalen
 *   (Jahreswechsel und letzter Festtag), heute Festtag mit offenem Selbst-Führen, ein laufender Lehrauftrag, ein Drache
 *   auf Expedition zu den Kristallhöhlen, der Himmelsgletscher bekannt und das Wrack als Gerücht (nachgetragen: die
 *   Gerüchte; das Seil fehlt). Einem Rivalen mit Züchter ist das Gestüt noch nicht begegnet: Ergebnisse aus Feldern mit
 *   ihm sind weggelassen (nachgetragen), er hat noch keine Akte. Die Pinnwand ist ungesehen (alle Zettel neu)
 * - `hoffest`: der Stand `rivalen` in der Woche des eigenen Hoffests (ADR 0049), Zielschießen mit zwei Gästen; noch
 *   ist niemand angemeldet
 * - `zuchttausch`: der Stand `rivalen`, mit Ammerland befreundet und von Wolkenweid geschätzt (ADR 0053); in der
 *   Eierkiste liegt ein eigenes Gelege
 * - `besuch`: der Stand `rivalen`, weitergespielt, bis sich der erste Züchter zu Besuch ankündigt (ADR 0054)
 * - `besuchDorf`: ebenso mit den Dorfkindern, die noch auf einen Drachen warten
 * - `besuchMoment`: ebenso mit den Dorfkindern, denen sich schon ein Drache gezeigt hat
 * - `szenario`, `szenarioGeschafft`, `szenarioVerfehlt`: ein laufendes, ein geschafftes und ein verfehltes Szenario (ADR 0056)
 * - `kraemer`: der Stand `ausgebaut` mit gekaufter Ausrüstung und einer Portion von dem, was Krämer Kaspar sucht (ADR 0055)
 */
import {
  AUFTRAGGEBER, DECK_ANFRAGER, aufnahmen, beiGestuet, sprichAuftrag, sprichDeckanfrage,
  LEBEN, WOCHEN_JE_JAHR,
  DISZIPLINEN, type Disziplin, GERAETE, type GeraetId, type PartnerArt, SPIEL_ART, type SpielArt, type Spielstand, type StartErgebnis, type Zeitraumbericht, baueAus, behalteJungtier, benenneDrache,
  RIVALEN, RIVALEN_MIT_GESICHT, type RivaleId, rivaleVon, aushaengeschilderImFeld, deckruedAusKatalog, feldBesetzung, merkeRivalenBegegnungen, rivaleBegegnet, veranstaltung, bereiteStartVor, kalender, bruteAus, bruthausInfo, deckkatalog, eigeneDrachen, festtagInWoche, freieBoxen,
  freieZuchtbuchPlaetze, gibEiAb, verkaufeDrache, kaufeDrache, kaufeGeraet, istZuchtreif, kinderstubeInfo, lebensphase, markiereGelesen, naechsteWoche,
  neuesSpiel, pruefeAusbrueten, pruefeEintragung, pruefeKauf, pruefeStart, pruefeVerpaarung, stallDrachen,
  standardArtVon, stellePersonalEin, type AusflugszielId, type GeruechtId, type ProbenAusfuehrung, ausflugsProbe, beginneAusflug, besondereTage,
  kaufeGegenstand, waehleTraining, pruefeAusflug, schatzkarte, waehleImAusflug, brecheAuf, fertige, gebaeudeStufe, istUnterwegs, pruefeExpedition, werkbank, LEHRAUFTRAG, ausstellbareStuecke, BESONDERE_FUNDSTUECKE, erinnerungen, type FundstueckId, haengeAuf, legeInsLager, nimmFundstueckAuf, stelleAuf, widmeGedenktafel, TECHNIKEN, beginneLehrauftrag, lehrauftraege, pruefeLehrauftrag, veranstaltungFuer, trageInZuchtbuchEin, verpaareDrachen, vermittleDrache, werteStartAus, zuchtbuch, pruefeVorhaben, waehleVorhaben, mitBlessur, pruefeTechnik, uebeTechnik, ligaGegner, type Liga, type Veranstaltung, nennungen, belegtNennung, DISZIPLIN,
  auftraegeVon, type Deckanfrage, type Lieferauftrag,
  absoluteWoche, meisterschaftsWoche, naechsteMeisterschaft, richteFestAus, VERHAELTNIS_STUFE, mitVerhaeltnis, besuchInfo, zeigeBesuch, gegenstandsAngebot, kraemerGesuch, SZENARIEN, type SzenarioId,
} from '@drachen/kern';

const DEMO_NAMEN = [
  'start', 'schlupf', 'kinderstube', 'erwachsen', 'ausgebaut', 'zucht', 'jungtiere', 'lindwurm', 'zielschiessen', 'schiessmeisterschaft', 'schaumeisterschaft', 'rennmeisterschaft', 'trainingsplatz', 'trophaeenzimmer',
  'abenteuer', 'proben', 'horn', 'grauschwinge', 'expedition', 'wildfang', 'rivalen', 'kampf', 'turnier', 'himmelsdrache', 'kontor', 'auftraege', 'hoffest', 'zuchttausch', 'besuch', 'besuchDorf', 'besuchMoment', 'kraemer', 'szenario', 'szenarioGeschafft', 'szenarioVerfehlt',
] as const;
export type DemoName = (typeof DEMO_NAMEN)[number];

const DEMO_SEED = 4711;
/** Seed des Vorführstands `zucht` (Gründerin mit Gelegen aus zwei Eiern). */
const ZUCHT_SEED = 1;

export function istDemo(name: string): name is DemoName {
  return (DEMO_NAMEN as readonly string[]).includes(name);
}

const reich = (s: Spielstand, geld: number): Spielstand => ({ ...s, gestuet: { ...s.gestuet, geld: Math.max(s.gestuet.geld, geld) } });

/** Aktion versuchen; was nicht geht (Seed, Zufall), lässt den Stand unverändert. */
function versuche(s: Spielstand, f: (s: Spielstand) => Spielstand): Spielstand {
  try {
    return f(s);
  } catch {
    return s;
  }
}

interface Demo {
  stand: Spielstand;
  bericht: Zeitraumbericht | null;
}

/** Mit einem Vorhaben für die Jahreszeit: „Kennenlernen“ mit Funkel (er führt durch die Abenteuer), sonst mit dem ersten möglichen Drachen. */
function vorgenommen(s: Spielstand): Spielstand {
  const moeglich = stallDrachen(s).filter((x) => pruefeVorhaben(s, 'kennenlernen', x.id) === null);
  const d = moeglich.find((x) => x.rufname === 'Funkel') ?? moeglich[0];
  return s.zuwendung.vorhaben === null && d ? waehleVorhaben(s, 'kennenlernen', d.id) : s;
}

/** Eine Woche weiter (wie „Nur eine Woche“); vorher ist etwas für die Jahreszeit vorgenommen. */
function woche(s: Spielstand): { stand: Spielstand; bericht: Zeitraumbericht } {
  const r = naechsteWoche(vorgenommen(s));
  return { stand: r.stand, bericht: r.bericht };
}

function start(): Demo {
  return { stand: neuesSpiel(DEMO_SEED), bericht: null };
}

function schlupf(seed: number = DEMO_SEED): Demo {
  const s = neuesSpiel(seed);
  let r = woche(s);
  r = woche(r.stand);
  return { stand: r.stand, bericht: r.bericht };
}

/** Unbenannte Drachen benennen (Funkel, Glimmer, …). */
function benenne(s0: Spielstand): Spielstand {
  let s = s0;
  const namen = ['Funkel', 'Glimmer', 'Zunder', 'Ember', 'Asche', 'Flimmer', 'Lohe', 'Kohle', 'Ruß', 'Docht', 'Fackel', 'Zinder', 'Bernstein', 'Talg'];
  for (const d of stallDrachen(s).filter((x) => !x.benannt)) {
    const name = namen.find((n) => !Object.values(s.drachen).some((x) => x.rufname === n));
    if (name) s = versuche(s, (x) => benenneDrache(x, d.id, name));
  }
  return s;
}

function kinderstube(): Demo {
  let { stand: s } = schlupf();
  s = benenne(s);
  // Zeit für die Jungen
  if (pruefeVorhaben(s, 'jungenzeit') === null) s = waehleVorhaben(s, 'jungenzeit');
  let r = woche(s);
  r = woche(r.stand);
  return { stand: r.stand, bericht: r.bericht };
}

/** Festtag dieser Woche: bis zu drei Drachen nennen, den ersten selbst führen (gut gespielt), die anderen das Personal. */
function festtag(s0: Spielstand): Spielstand {
  let s = s0;
  const f = festtagInWoche(s.woche);
  if (!f) return s;
  for (const d of eigeneDrachen(s)) {
    // Den Ligakampf (ADR 0033) nennen die Vorführstände nur, solange Nennungen frei sind – wie vor der Kampfliga.
    const frei = nennungen(s, f.id).frei > 0;
    const v = f.veranstaltungen.find((x) => (frei || belegtNennung(x.modus)) && pruefeStart(s, x.id, d.id) === null);
    if (!v) continue;
    s = versuche(s, (x) => bereiteStartVor(x, v.id, d.id).stand);
  }
  for (const start of s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id)) {
    s = versuche(s, (x) => werteStartAus(x, start.id, start.fuehrung === 'selbst' ? 0.92 : 'coach').stand);
  }
  return s;
}

function ausgebaut(): Demo {
  let { stand: s, bericht } = schlupf();
  s = benenne(s);
  s = reich(s, 12000);
  for (const g of ['stall', 'labor', 'labor', 'bruthaus', 'kontor', 'stall'] as const) s = versuche(s, (x) => baueAus(x, g));
  for (const g of ['messstand', 'pigmentprisma', 'erbfolgeAbakus', 'blutprobenkasten', 'schierlampe'] as const) s = versuche(s, (x) => kaufeGeraet(x, g));
  for (const p of ['tieraerztin-hella', 'talentspaeher-rudi', 'flugjockey-wendel']) s = versuche(s, (x) => stellePersonalEin(x, p));
  for (const a of s.markt.angebot.slice(0, 2)) if (pruefeKauf(s, a.id) === null) s = versuche(s, (x) => kaufeDrache(x, a.id));

  // Bis zum Herbstmarkt (Woche 17): Wochen mit Zuwendung und Festtagen
  for (let i = 0; i < 40 && s.woche < 16; i++) {
    s = reich(s, 4000);
    s = festtag(s);
    if (pruefeVorhaben(s, 'jungenzeit') === null) s = waehleVorhaben(s, 'jungenzeit');
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
  }

  // Eine zuchtreife Stute vom Händler dazu, dann das neue Gelege: ein Ei ins Nest, eines bleibt in der Eierkiste
  const stute = s.markt.angebot.find((a) => a.drache.geschlecht === 'weiblich' && istZuchtreif(a.drache, s.woche) && pruefeKauf(s, a.id) === null);
  if (stute) s = versuche(s, (x) => kaufeDrache(x, stute.id));
  const weibchen = stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && istZuchtreif(d, s.woche));
  const maennchen = stallDrachen(s).filter((d) => d.geschlecht === 'maennlich' && istZuchtreif(d, s.woche));
  // Ein Gelege mit mindestens zwei Eiern (für die Aufnahme: eines ins Nest, eines in die Eierkiste). Der Zufall
  // hängt am Zähler im Spielstand; weitere Versuche verschieben ihn deterministisch.
  const vorGelege = s;
  for (let versuch = 0; versuch < 24; versuch++) {
    let t: Spielstand = { ...vorGelege, zufall: { ...vorGelege.zufall, zaehler: vorGelege.zufall.zaehler + versuch } };
    for (const m of weibchen) {
      const v = maennchen.find((x) => pruefeVerpaarung(t, m.id, x.id) === null);
      if (v) t = versuche(t, (x) => verpaareDrachen(x, m.id, v.id).stand);
    }
    s = t;
    if (Object.values(t.eier).filter((e) => e.zustand === 'gelagert').length >= 2) break;
  }
  const gelagert = Object.values(s.eier).filter((e) => e.zustand === 'gelagert');
  if (gelagert.length > 1) s = versuche(s, (x) => bruteAus(x, gelagert[0]!.id));

  // Post: nur die letzten Briefe ungelesen
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  // Festtag: ein selbst geführter Start wartet am Anschlagbrett aufs Minispiel
  const f = festtagInWoche(s.woche);
  if (f) {
    const d = stallDrachen(s).find((x) => f.veranstaltungen.some((v) => pruefeStart(s, v.id, x.id) === null));
    const v = d ? f.veranstaltungen.find((x) => pruefeStart(s, x.id, d.id) === null) : undefined;
    if (d && v) s = versuche(s, (x) => bereiteStartVor(x, v.id, d.id, { fuehrung: 'selbst' }).stand);
  }
  return { stand: s, bericht };
}

/** Das Jungtier der Kinderstube wird erwachsen: Die Entscheidung steht an (eine Box ist frei). */
function erwachsen(): Demo {
  let { stand: s, bericht } = kinderstube();
  for (let i = 0; i < 16 && !kinderstubeInfo(s).tiere.some((t) => t.entscheidungFaellig); i++) {
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
  }
  return { stand: s, bericht };
}

/** Mögliche Väter in der gewünschten Reihenfolge der Arten (eigene Männchen, Rückdecker, Deckrüden). */
function vaeter(s: Spielstand, arten: readonly PartnerArt[]): string[] {
  return arten.flatMap((a) => (a === 'deckrued' ? deckkatalog(s).map((d) => d.id)
    : a === 'rueckdeckung' ? zuchtbuch(s).filter((e) => e.rueckdecker).map((e) => e.id)
      : stallDrachen(s).filter((d) => d.geschlecht === 'maennlich').map((d) => d.id)));
}

/** Der erste Vater, mit dem es jetzt ginge. */
function partner(s: Spielstand, mutter: string, arten: readonly PartnerArt[]): string | undefined {
  return vaeter(s, arten).find((id) => pruefeVerpaarung(s, mutter, id) === null);
}

/**
 * Verpaart ein Weibchen, bis ein Gelege mit mindestens `mindestens` Eiern entsteht. Der Zufall hängt am Zähler im
 * Spielstand; weitere Versuche verschieben ihn deterministisch. Gelingt nichts, bleibt der Stand.
 */
function gelege(s0: Spielstand, mutter: string, arten: readonly PartnerArt[], mindestens = 1): { stand: Spielstand; eier: string[] } {
  const v = partner(s0, mutter, arten);
  return v ? gelegeMit(s0, mutter, v, mindestens) : { stand: s0, eier: [] };
}

/** Wie `gelege`, mit festem Vater. */
function gelegeMit(s0: Spielstand, mutter: string, v: string, mindestens = 1): { stand: Spielstand; eier: string[] } {
  if (pruefeVerpaarung(s0, mutter, v) !== null) return { stand: s0, eier: [] };
  for (let versuch = 0; versuch < 30; versuch++) {
    const t: Spielstand = { ...s0, zufall: { ...s0.zufall, zaehler: s0.zufall.zaehler + versuch } };
    try {
      const r = verpaareDrachen(t, mutter, v);
      if (r.ergebnis.eier.length >= mindestens) return { stand: r.stand, eier: r.ergebnis.eier.map((e) => e.id) };
    } catch {
      break;
    }
  }
  return { stand: s0, eier: [] };
}

/**
 * Verschiebt den Zufallszähler, bis `gelingt` zutrifft (deterministisch), damit eine Vorführung nicht am Würfel hängt.
 * Gelingt es nie, bleibt der Stand.
 */
function mitGlueck(s: Spielstand, gelingt: (s: Spielstand) => boolean): Spielstand {
  for (let versuch = 0; versuch < 30; versuch++) {
    const t: Spielstand = { ...s, zufall: { ...s.zufall, zaehler: s.zufall.zaehler + versuch } };
    if (gelingt(t)) return t;
  }
  return s;
}

/** Stand `zucht`, in dem die nächste Verpaarung mit jedem Deckrüden einer verbreiteten Art mindestens zwei Eier bringt. */
function zuchtVorfuehrung(): Demo {
  const { stand, bericht } = zucht();
  const rueden = deckkatalog(stand).filter((d) => {
    const art = standardArtVon(d.artanteile);
    return art !== null && SPIEL_ART[art].verbreitung.art === 'verbreitet';
  });
  const paare = stuten(stand).flatMap((m) => rueden.map((r) => [m, r.id] as const)).filter(([m, r]) => pruefeVerpaarung(stand, m, r) === null);
  return { stand: mitGlueck(stand, (t) => paare.every(([m, r]) => verpaareDrachen(t, m, r).ergebnis.eier.length >= 2)), bericht };
}

/** Zuchtreife eigene Weibchen im Stall. */
const stuten = (s: Spielstand): string[] =>
  stallDrachen(s).filter((d) => d.geschlecht === 'weiblich' && !d.kinderstube && istZuchtreif(d, s.woche)).map((d) => d.id);

/** Gelagerte Eier versorgen: je Gelege das erste ins Nest (wenn frei), die übrigen an Halter. */
function versorgeEier(s0: Spielstand): Spielstand {
  let s = s0;
  const gesehen = new Set<string>();
  for (const e of bruthausInfo(s).eier.filter((x) => x.zustand === 'gelagert')) {
    const schluessel = `${e.mutter.id}:${e.vater.id}:${e.gelegt}`;
    if (!gesehen.has(schluessel) && pruefeAusbrueten(s, e.id) === null) s = versuche(s, (x) => bruteAus(x, e.id));
    else s = versuche(s, (x) => gibEiAb(x, e.id).stand);
    gesehen.add(schluessel);
  }
  return s;
}

/** Schlupfbriefe bis zur Woche `bis` eintragen (bei vollem Buch weicht der älteste Eintrag) und als gelesen markieren. */
function schlupfbriefeEintragen(s0: Spielstand, bis: number): Spielstand {
  let s = s0;
  for (const b of s.post.filter((x) => x.art === 'schlupfbrief' && !x.gelesen && x.woche <= bis)) {
    const id = b.drachenId;
    if (id) {
      const ersetzt = freieZuchtbuchPlaetze(s) <= 0 ? s.zucht.zuchtbuch[0] : undefined;
      if (pruefeEintragung(s, id, ersetzt) === null) s = versuche(s, (x) => trageInZuchtbuchEin(x, id, ersetzt ? { ersetzt } : {}));
    }
    s = markiereGelesen(s, b.id);
  }
  return s;
}

/**
 * Knapp zwei Jahre Zucht über die Kernfunktionen, so wie ein Spieler sie über die Oberfläche spielen würde – fest aus
 * dem Seed. Am Ende: Halterbriefe der Woche 21, ein frischer Schlupfbrief (Ei zwei Wochen vorher an einen Halter) und
 * ein neues Gelege mit mehreren Eiern in der Eierkiste.
 */
function zucht(): Demo {
  const ZIEL = 24 + 20; // Jahr 2, Woche 21
  // eigener Seed: Bei 4711 legt die Gründerin nur Gelege mit einem Ei – zum Vergleichen am Ei braucht es mehr
  let { stand: s, bericht } = schlupf(ZUCHT_SEED);
  s = benenne(s);
  s = reich(s, 30000);
  for (const g of ['stall', 'stall', 'labor', 'labor', 'labor', 'bruthaus', 'bruthaus', 'kontor'] as const) s = versuche(s, (x) => baueAus(x, g));
  for (const g of Object.keys(GERAETE) as GeraetId[]) s = versuche(s, (x) => kaufeGeraet(x, g));
  for (const p of ['tieraerztin-hella', 'talentspaeher-rudi', 'flugjockey-wendel']) s = versuche(s, (x) => stellePersonalEin(x, p));
  const zukauf = s.markt.angebot.find((a) => a.drache.geschlecht === 'weiblich' && pruefeKauf(s, a.id) === null) ?? s.markt.angebot.find((a) => pruefeKauf(s, a.id) === null);
  if (zukauf) s = versuche(s, (x) => kaufeDrache(x, zukauf.id));

  for (let i = 0; i < 80 && s.woche < ZIEL - 2; i++) {
    s = reich(s, 6000);
    s = festtag(s);
    s = benenne(s);
    // Gelege, abwechselnd mit Deckrüden, eigenen Männchen und Rückdeckern – nicht mehr in den letzten Wochen
    if (s.woche < ZIEL - 14) {
      const folge: readonly PartnerArt[][] = [['deckrued', 'eigen'], ['eigen', 'deckrued'], ['rueckdeckung', 'deckrued', 'eigen']];
      for (const m of stuten(s)) {
        const g = gelege(s, m, folge[i % folge.length]!, 2);
        s = g.eier.length ? g.stand : gelege(s, m, folge[i % folge.length]!).stand;
      }
    }
    s = versorgeEier(s);
    // Kinderstube: Töchter behalten (sie legen im zweiten Jahr), Söhne an Halter vermitteln (Rückdecker im Zuchtbuch)
    for (const t of kinderstubeInfo(s).tiere.filter((x) => x.entscheidungFaellig)) {
      const behalten = s.drachen[t.drachenId]?.geschlecht === 'weiblich' && freieBoxen(s) > 1;
      s = behalten ? versuche(s, (x) => behalteJungtier(x, t.drachenId)) : versuche(s, (x) => vermittleDrache(x, t.drachenId).stand);
    }
    s = schlupfbriefeEintragen(s, ZIEL - 3);
    if (pruefeVorhaben(s, 'jungenzeit') === null) s = waehleVorhaben(s, 'jungenzeit');
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
  }

  // Zwei Wochen vor dem Ende: ein Gelege mit einem Deckrüden, alle Eier an Halter (der frische Schlupfbrief)
  const [erste, zweite] = stuten(s).filter((m) => partner(s, m, ['deckrued', 'eigen', 'rueckdeckung']));
  if (erste) {
    const g = gelege(s, erste, ['deckrued', 'eigen'], 1);
    s = g.stand;
    for (const e of g.eier) s = versuche(s, (x) => gibEiAb(x, e).stand);
  }
  for (let i = 0; i < 2; i++) {
    s = reich(s, 6000);
    s = festtag(s);
    s = versorgeEier(s);
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
  }
  s = benenne(s);
  // Das neue Gelege: mehrere Eier in der Eierkiste, zum Vergleichen
  const mutter = (zweite && partner(s, zweite, ['rueckdeckung', 'deckrued', 'eigen']) ? zweite : undefined) ?? stuten(s).find((m) => partner(s, m, ['rueckdeckung', 'deckrued', 'eigen']));
  if (mutter) {
    let g = gelege(s, mutter, ['rueckdeckung', 'deckrued', 'eigen'], 3);
    if (g.eier.length === 0) g = gelege(s, mutter, ['rueckdeckung', 'deckrued', 'eigen'], 2);
    s = g.stand;
  }
  // Post: nur die letzten Briefe und der frische Schlupfbrief ungelesen
  const neueste = new Set(s.post.slice(-4).map((b) => b.id));
  for (const b of s.post) if (!b.gelesen && !neueste.has(b.id) && b.art !== 'schlupfbrief') s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

/**
 * Zwei Jungtiere zugleich in der Kinderstube (Brutgewölbe, zwei Plätze): Das neue Gelege des Stands `zucht` kommt ins
 * Nest, bis beide geschlüpft und in die Kinderstube gezogen sind. Schlüpft eines nicht, beginnt die Brut mit
 * verschobenem Zufallszähler neu (deterministisch).
 */
function jungtiere(): Demo {
  const vorher = zucht();
  const s0 = vorher.stand;
  let ergebnis: Demo = vorher;
  for (let versuch = 0; versuch < 20; versuch++) {
    let s: Spielstand = { ...s0, zufall: { ...s0.zufall, zaehler: s0.zufall.zaehler + versuch } };
    for (const e of Object.values(s.eier)) if (pruefeAusbrueten(s, e.id) === null) s = versuche(s, (x) => bruteAus(x, e.id));
    let bericht = vorher.bericht;
    for (let i = 0; i < 8 && kinderstubeInfo(s).tiere.length < 2; i++) {
      const r = woche(s);
      s = benenne(r.stand);
      bericht = r.bericht;
    }
    ergebnis = { stand: s, bericht };
    if (kinderstubeInfo(s).tiere.length >= 2) break;
  }
  return ergebnis;
}

/** Tiere einer Art (Hauptart) im Händlerangebot bzw. im Deckkatalog. */
const angebotDerArt = (s: Spielstand, art: SpielArt) => s.markt.angebot.filter((a) => standardArtVon(a.drache.artanteile) === art);
const ruedenDerArt = (s: Spielstand, art: SpielArt) => deckkatalog(s).filter((d) => d.artId === art);

/**
 * Der Lindwurm im Spiel (ADR 0017), aus dem Stand `zucht` (Ruf 25, ein Lindwurm im Angebot, ein Lindwurm-Rüde im
 * Deckkatalog): Kauf der Lindwurm-Stute, Wyvern-Stute × Lindwurm-Rüde (Kriechwyvern, ein Ei ins Nest, die übrigen an
 * Halter), Wochen bis zu einem späteren Festtag mit frischem Händlerangebot, dann ein Lindwurm-Gelege mit dem
 * Lindwurm-Rüden der neuen Jahreszeit (das Ei bleibt in der Eierkiste).
 */
function lindwurm(): Demo {
  let { stand: s, bericht } = zucht();
  s = reich(s, 6000);
  const kauf = angebotDerArt(s, 'lindwurm').find((a) => a.drache.geschlecht === 'weiblich' && pruefeKauf(s, a.id) === null)
    ?? angebotDerArt(s, 'lindwurm').find((a) => pruefeKauf(s, a.id) === null);
  if (kauf) s = versuche(s, (x) => kaufeDrache(x, kauf.id));
  const lw = kauf?.drache.id;
  // Kriechwyvern: eine eigene Wyvern-Stute mit dem Lindwurm-Rüden des Katalogs
  const wyvernStute = stuten(s).find((id) => standardArtVon(s.drachen[id]!.artanteile) === 'wyvern');
  const rued = ruedenDerArt(s, 'lindwurm')[0];
  let kriechEi: string | undefined;
  if (wyvernStute && rued) {
    const k = gelegeMit(s, wyvernStute, rued.id, 2);
    s = k.stand;
    kriechEi = k.eier[0];
    if (kriechEi) s = { ...s, eier: { ...s.eier, [kriechEi]: { ...s.eier[kriechEi]!, schlupfSicher: true } } };
  }
  s = versorgeEier(s);
  // Bis zum übernächsten Festtag oder dem ersten nach dem Schlupf: Der Kriechwyvern schlüpft, die Händlerin frischt ihr Angebot auf.
  let festtage = 0;
  for (let i = 0; i < 18; i++) {
    if (lw && festtagInWoche(s.woche)) s = selbstStart(s, lw, 'rennen', 0.85);
    const r = woche(reich(s, 3000));
    s = benenne(versorgeEier(r.stand));
    bericht = r.bericht;
    if (festtagInWoche(s.woche) && ++festtage >= 2 && !(kriechEi && s.eier[kriechEi])) break;
  }
  s = schlupfbriefeEintragen(s, s.woche);
  // Ein Lindwurm-Ei: die gekaufte Stute mit dem Lindwurm-Rüden der neuen Jahreszeit; es bleibt in der Eierkiste.
  const neuerRued = ruedenDerArt(s, 'lindwurm')[0];
  if (lw && neuerRued) s = gelegeMit(s, lw, neuerRued.id).stand;
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  // Am Festtag ist die Lindwurm-Stute für das Bodenrennen genannt; der Start wartet aufs Minispiel.
  if (lw) s = selbstStart(s, lw, 'rennen');
  return { stand: s, bericht };
}

/** Ruf, ab dem die Händlerin eine seltene Art mitbringt (`SPIEL_ART[art].verbreitung`); verbreitete Arten: 0. */
function rufFuer(art: SpielArt): number {
  const v = SPIEL_ART[art].verbreitung;
  switch (v.art) {
    case 'verbreitet': return 0;
    case 'selten': return v.abRuf;
    default: return v satisfies never;
  }
}

/**
 * Der Himmelsdrache im Spiel (ADR 0029), aus dem Stand `zucht`: Der Ruf wird auf die Schwelle der Art gehoben (nur hier
 * nachgetragen), dann kauft das Gestüt bei der Händlerin eine erwachsene Stute (je Auffrischung bringt sie einen
 * Himmelsdrachen). Mit dem Himmelsdrachen-Rüden des Deckkatalogs legt sie ein Ei, das im Nest schlüpft. Eine zweite
 * Stute vom Händler legt am Festtag ein Ei, das in der Eierkiste liegt. Bis dahin frischt die Händlerin ihr Angebot
 * noch einmal auf; eine Box ist frei. Am Festtag ist die erste Stute für das Flugrennen genannt.
 */
function himmelsdrache(): Demo {
  let { stand: s, bericht } = zucht();
  s = reich(s, 6000);
  s = { ...s, gestuet: { ...s.gestuet, ruf: Math.max(s.gestuet.ruf, rufFuer('himmelsdrache')) } };
  const weiter = () => {
    const r = woche(reich(s, 3000));
    s = benenne(r.stand);
    bericht = r.bericht;
  };
  const art = (anteile: Spielstand['drachen'][string]['artanteile']) => standardArtVon(anteile);
  /** Wartet auf eine erwachsene Himmelsdrachen-Stute bei der Händlerin und kauft sie (bei vollem Stall geht ein Tier an einen Halter). */
  const kaufeStute = (): string | undefined => {
    for (let i = 0; i < 40; i++) {
      const a = angebotDerArt(s, 'himmelsdrache').find((x) => x.drache.geschlecht === 'weiblich' && lebensphase(x.drache, s.woche) === 'adult');
      if (a && freieBoxen(s) === 0) {
        const abzugeben = stallDrachen(s).find((d) => d.herkunft !== 'start' && art(d.artanteile) !== 'himmelsdrache');
        if (abzugeben) s = versuche(s, (x) => vermittleDrache(x, abzugeben.id).stand);
      }
      if (a && pruefeKauf(s, a.id) === null) {
        s = versuche(s, (x) => kaufeDrache(x, a.id));
        return a.drache.id;
      }
      weiter();
    }
    return undefined;
  };
  /** Ein Gelege der Stute mit dem Rüden der Art; `insNest`: gleich ausbrüten. */
  const lege = (stute: string | undefined, insNest: boolean): boolean => {
    const rued = ruedenDerArt(s, 'himmelsdrache')[0];
    if (!stute || !rued || pruefeVerpaarung(s, stute, rued.id) !== null) return false;
    const g = gelegeMit(s, stute, rued.id);
    s = g.stand;
    if (insNest) for (const e of g.eier) if (pruefeAusbrueten(s, e) === null) s = versuche(s, (x) => bruteAus(x, e));
    return g.eier.length > 0;
  };
  const erste = kaufeStute();
  for (let i = 0; i < 12 && !lege(erste, true); i++) weiter();
  // Schlüpft das Ei nicht, beginnt die Brut mit verschobenem Zufallszähler neu (deterministisch, wie `jungtiere`).
  const jung = () => eigeneDrachen(s).some((d) => art(d.artanteile) === 'himmelsdrache' && lebensphase(d, s.woche) !== 'adult');
  const gelegt = { stand: s, bericht };
  for (let versuch = 0; versuch < 20 && !jung(); versuch++) {
    s = { ...gelegt.stand, zufall: { ...gelegt.stand.zufall, zaehler: gelegt.stand.zufall.zaehler + versuch } };
    bericht = gelegt.bericht;
    for (let i = 0; i < 6 && !jung(); i++) weiter();
  }
  const zweite = kaufeStute();
  // Bis zum Festtag, mit mindestens einer weiteren Auffrischung bei der Händlerin; dort legt die zweite Stute ihr Ei.
  const ab = s.woche;
  for (let i = 0; i < 12 && !(s.markt.aufgefrischt > ab && festtagInWoche(s.woche)); i++) weiter();
  lege(zweite, false);
  // Eine Box bleibt frei, damit man den Himmelsdrachen der Händlerin kaufen kann.
  const abzugeben = stallDrachen(s).find((d) => d.herkunft !== 'start' && art(d.artanteile) !== 'himmelsdrache');
  if (freieBoxen(s) === 0 && abzugeben) s = versuche(s, (x) => vermittleDrache(x, abzugeben.id).stand);
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  if (erste) s = selbstStart(s, erste, 'rennen');
  return { stand: s, bericht };
}

/** Wochen weiter bis zum nächsten Festtag (offene Starts des heutigen trägt vorher das Personal aus). */
function bisFesttag(s0: Spielstand): { stand: Spielstand; bericht: Zeitraumbericht | null } {
  let s = s0;
  let bericht: Zeitraumbericht | null = null;
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  for (let i = 0; i < 12; i++) {
    const r = woche(reich(s, 3000));
    s = benenne(r.stand);
    bericht = r.bericht;
    if (festtagInWoche(s.woche)) break;
  }
  return { stand: s, bericht };
}

function zielschiessen(): Demo {
  let { stand: s, bericht } = ausgebaut();
  s = versuche(reich(s, 6000), (x) => stellePersonalEin(x, 'schiessmeister-konrad'));
  ({ stand: s, bericht } = bisFesttag(s));
  const f = festtagInWoche(s.woche);
  const schuetze = stallDrachen(s).find((d) => {
    const v = f ? veranstaltungFuer(s, f.id, 'dorf', 'zielschiessen', d.id) : null;
    return v !== null && pruefeStart(s, v.id, d.id) === null;
  })?.id;
  if (schuetze) s = selbstStart(s, schuetze, 'zielschiessen', 0.9);
  const r = bisFesttag(s);
  s = r.stand;
  bericht = r.bericht ?? bericht;
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  if (schuetze) s = selbstStart(s, schuetze, 'zielschiessen');
  return { stand: s, bericht };
}

/** Weiter bis zur nächsten Meisterschaft der Disziplin; der erste Drache, der darf, tritt selbst an. */
function bisMeisterschaft(anfang: Demo, disziplin: Disziplin): Demo {
  let { stand: s, bericht } = anfang;
  const ziel = naechsteMeisterschaft(disziplin, s.woche);
  for (let i = 0; i < 24 && s.woche < ziel; i++) {
    const r = bisFesttag(s);
    s = r.stand;
    bericht = r.bericht ?? bericht;
  }
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  for (const d of stallDrachen(s)) {
    s = selbstStart(s, d.id, disziplin);
    if (s.wettbewerb.offeneStarts.some((x) => x.drachenId === d.id)) break;
  }
  return { stand: s, bericht };
}

/**
 * Nennt den Drachen am Festtag dieser Woche in der Disziplin (Dorfliga, seine Klasse), selbst geführt; mit `p` wird der
 * Start gleich ausgewertet, sonst wartet er aufs Minispiel.
 */
function selbstStart(s0: Spielstand, drachenId: string, disziplin: Disziplin, p?: number): Spielstand {
  const f = festtagInWoche(s0.woche);
  const v = f ? veranstaltungFuer(s0, f.id, 'dorf', disziplin, drachenId) : null;
  if (!v) return s0;
  let s = versuche(s0, (x) => bereiteStartVor(x, v.id, drachenId, { fuehrung: 'selbst' }).stand);
  const start = s.wettbewerb.offeneStarts.find((x) => x.drachenId === drachenId && x.veranstaltungId === v.id);
  if (start && p !== undefined) s = versuche(s, (x) => werteStartAus(x, start.id, p).stand);
  return s;
}

/** Erster Drache, dem der Coach eine Meistertechnik seiner Anlage lehren kann (außer `ausser`): Lehrauftrag beginnen. */
function lehre(s: Spielstand, coachId: string, ausser?: string): { stand: Spielstand; drachenId: string | null } {
  const meister = Object.values(TECHNIKEN).filter((t) => t.lernweg.weg === 'lehrauftrag').map((t) => t.id);
  for (const d of stallDrachen(s)) {
    if (d.id === ausser) continue;
    const t = meister.find((id) => pruefeLehrauftrag(s, coachId, d.id, id) === null);
    if (t) return { stand: beginneLehrauftrag(s, coachId, d.id, t), drachenId: d.id };
  }
  return { stand: s, drachenId: null };
}

function trainingsplatzDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 8000);
  // Präsentationsring Stufe 1, Flugparcours bis Stufe 2 (dort lehrt der Flugjockey), Schießstand bleibt Wiese
  for (const g of ['praesentationsring', 'flugparcours', 'flugparcours'] as const) s = versuche(s, (x) => baueAus(x, g));
  const coach = 'flugjockey-wendel';
  const erster = lehre(s, coach);
  s = erster.stand;
  for (let i = 0; i < LEHRAUFTRAG.wochen + 2 && lehrauftraege(s).length > 0; i++) {
    const r = woche(reich(s, 3000));
    s = benenne(r.stand);
    bericht = r.bericht;
  }
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  // Ein zweiter Lehrauftrag läuft seit zwei Wochen
  s = lehre(s, coach, erster.drachenId ?? undefined).stand;
  for (let i = 0; i < 2; i++) {
    const r = woche(reich(s, 3000));
    s = benenne(r.stand);
    bericht = r.bericht;
  }
  // Training (ADR 0039): abwechselnd Schau und Rennen an den gebauten Anlagen, der letzte Drache trainiert nicht
  stallDrachen(s).slice(0, -1).forEach((d, i) => {
    s = versuche(s, (x) => waehleTraining(x, d.id, i % 2 === 0 ? 'schau' : 'rennen'));
  });
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

/** Ein nachgetragenes Ergebnis (nur für Vorführstände): ein Sieg bzw. Platz an einem früheren Festtag. */
function nachgetragen(s: Spielstand, n: number, drachenId: string, e: Pick<StartErgebnis, 'liga' | 'disziplin' | 'platz' | 'meisterschaft' | 'woche'>): StartErgebnis {
  return {
    startId: `V${n}`, veranstaltungId: `vorfuehrung-${n}`, veranstaltung: e.meisterschaft ? DISZIPLIN[e.disziplin].meisterschaft : `Festtag ${n}`, festtag: `vorfuehrung-${n}`,
    fuehrung: 'selbst', drachenId, p: 0.8, quelleP: 'spieler', ergebnis: 80, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
    ...e, woche: Math.min(e.woche, s.woche - 1),
  };
}

function mitChampion(s: Spielstand): Spielstand {
  const id = eigeneDrachen(s)[0]?.id;
  if (!id) return s;
  const siege = (['rennen', 'zielschiessen', 'rennen'] as const).map((disziplin, i) =>
    nachgetragen(s, 90 + i, id, { liga: i === 1 ? 'regional' : 'dorf', disziplin, platz: 1, meisterschaft: true, woche: s.woche - 3 + i }));
  return { ...s, wettbewerb: { ...s.wettbewerb, ergebnisse: [...s.wettbewerb.ergebnisse.filter((e) => e.drachenId !== id || !e.meisterschaft), ...siege] } };
}

function trophaeenzimmerDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  const [erster, zweiter, dritter] = eigeneDrachen(s).map((d) => d.id);
  if (!erster || !zweiter) return { stand: s, bericht };
  // große Stücke: ein Meistertitel (Regionalliga) und zwei Stücke der Königlichen Liga
  s = {
    ...s,
    wettbewerb: {
      ...s.wettbewerb,
      ergebnisse: [
        ...s.wettbewerb.ergebnisse,
        nachgetragen(s, 1, erster, { liga: 'regional', disziplin: 'schau', platz: 1, meisterschaft: true, woche: absoluteWoche(1, meisterschaftsWoche('schau')) }),
        nachgetragen(s, 2, zweiter, { liga: 'koeniglich', disziplin: 'rennen', platz: 2, meisterschaft: false, woche: 11 }),
        nachgetragen(s, 3, zweiter, { liga: 'regional', disziplin: 'rennen', platz: 1, meisterschaft: false, woche: 12 }),
        nachgetragen(s, 4, erster, { liga: 'koeniglich', disziplin: 'schau', platz: 3, meisterschaft: false, woche: 13 }),
      ],
    },
  };
  // alle besonderen Fundstücke des Katalogs (die Schätze der Schatzsuchen, das Horn und die 7 Bannstücke), gefunden von Drachen des Gestüts
  (Object.keys(BESONDERE_FUNDSTUECKE) as FundstueckId[]).forEach((id, i) => {
    s = nimmFundstueckAuf(s, id, i % 2 === 0 ? erster : zweiter).stand;
  });
  // neue Stücke stellen sich von selbst in die Vitrine; hier räumt der Vorführstand sie selbst ein (weiter unten)
  s = { ...s, trophaeenzimmer: { ...s.trophaeenzimmer, vitrine: [] } };
  // alle sechs Bannstück-Lösungen an der Werkbank sind abgeschlossen → Halle des Wächters mit 7 gelösten Stücken
  const geloestEintrag = { woche: Math.max(1, s.woche - 1), drachenId: erster };
  s = {
    ...s,
    werkbank: {
      gefertigt: {
        ...s.werkbank.gefertigt,
        glockenKloeppel: geloestEintrag,
        laterneEntzuenden: geloestEintrag,
        windharfeStimmen: geloestEintrag,
        handschuhWaermen: geloestEintrag,
        namensbandPolieren: geloestEintrag,
        steineiWaermen: geloestEintrag,
      },
    },
  };
  // von selbst stehen große Stücke auf beiden Ehrenplätzen und oben im Schrank; selbst eingeräumt: ein kleines Stück
  // und das große vom zweiten Ehrenplatz in die Truhe (der zweite Ehrenplatz ist frei)
  const klein = ausstellbareStuecke(s).filter((x) => x.art === 'trophaee' && x.ort?.ort === 'pokalschrank' && !x.nurOben).at(-1);
  if (klein) s = versuche(s, (x) => legeInsLager(x, klein.stueck));
  const zweitesPodest = ausstellbareStuecke(s).find((x) => x.ort?.ort === 'ehrenplatz' && x.ort.platz === 1);
  if (zweitesPodest) s = versuche(s, (x) => legeInsLager(x, zweitesPodest.stueck));
  // in der Vitrine der Kompass; die übrigen Fundstücke liegen in der Truhe
  s = versuche(s, (x) => stelleAuf(x, { art: 'fundstueck', id: 'kompass' }, { ort: 'vitrine', lage: { spalte: 0, zeile: 0 } }));
  // ein verstorbener Drache (Abschied nachgetragen): Sein Bildnis hängt als Gedenktafel
  const abschied = dritter ?? zweiter;
  const d = s.drachen[abschied]!;
  s = {
    ...s,
    drachen: { ...s.drachen, [abschied]: { ...d, status: 'verabschiedet' } },
    ahnengalerie: [...s.ahnengalerie, { drachenId: abschied, name: d.name, geschluepft: d.geschluepft, verabschiedet: s.woche - 1, titel: [], siege: 0, rahmen: 'holz' }],
  };
  s = versuche(s, (x) => widmeGedenktafel(x, abschied));
  // an der Wand: Bildnis, erste Schleife, Gedenktafel; die übrigen Rahmenplätze bleiben frei
  const liste = erinnerungen(s);
  const bildnis = liste.find((e) => e.art === 'bildnis' && !e.gedenktafel && e.drachenId === erster);
  const schleife = liste.find((e) => e.art === 'schleife');
  const tafel = liste.find((e) => e.art === 'bildnis' && e.drachenId === abschied);
  for (const [e, platz] of [[bildnis, 0], [schleife, 2], [tafel, 3]] as const) {
    if (e) s = versuche(s, (x) => haengeAuf(x, e.erinnerung, platz));
  }
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

/** Ein besonderer Tag mit Ausflug: Fehlt der Tag, vergeht vorher eine Woche (bis zu einer Jahreszeit lang). */
function mitTag(s0: Spielstand, drachenId: string, ziel: AusflugszielId): { stand: Spielstand; bericht: Zeitraumbericht | null } {
  let s = s0;
  let bericht: Zeitraumbericht | null = null;
  for (let i = 0; i < 8 && pruefeAusflug(s, drachenId, ziel) !== null; i++) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

/**
 * Ein Ausflug mit der ersten Wahl; verlangt sie eine Probe, wird sie gespielt, wie `ausfuehrung` es aus der Aufgabe
 * macht. Liefert den Stand danach (unverändert, wenn der Ausflug nicht ging).
 */
function ausflugMit(
  s0: Spielstand, drachenId: string, ziel: AusflugszielId, ausfuehrung?: (s: Spielstand) => ProbenAusfuehrung,
): { stand: Spielstand; bericht: Zeitraumbericht | null } {
  const t = mitTag(s0, drachenId, ziel);
  return {
    stand: versuche(t.stand, (x) => {
      const nach = beginneAusflug(x, drachenId, ziel).stand;
      // Folgeszenen am selben Tag (etwa die Schlussstation nach der Grabung, C3) mit der ersten Wahl zu Ende spielen.
      let r = waehleImAusflug(nach, 0, ausfuehrung?.(nach));
      while (r.ergebnis.folge) r = waehleImAusflug(r.stand, 0);
      return r.stand;
    }),
    bericht: t.bericht,
  };
}

function abenteuerDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  const drache = eigeneDrachen(s).find((d) => pruefeAusflug(s, d.id, 'wald') === null || lebensphase(d, s.woche) === 'adult');
  if (!drache) return { stand: s, bericht };
  // nachgetragen: die Gerüchte (im Spiel kommen sie aus Ausflugsszenen am Wald, an der Küste und bei den Ruinen)
  const geruechte: GeruechtId[] = ['koehlerin', 'drachenreiter', 'burggraben', 'wrack'];
  s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...new Set([...s.ausfluege.geruechte, ...geruechte])] } };
  s = reich(s, 400);
  for (const g of ['spaten', 'laterne'] as const) s = versuche(s, (x) => kaufeGegenstand(x, g));
  const schritte: [AusflugszielId, ((x: Spielstand) => ProbenAusfuehrung)?][] = [
    // Köhlerin: Hütte (Skizze), dann die Grabung an der richtigen Stelle (der Vorführstand kennt sie aus dem Kern)
    ['wald'],
    ['wald', (x) => ({ grabung: schatzkarte(x.zufall.seed, 'koehlerin').schatz })],
    // Drachenreiter: Burgkeller mit der Probe „Ranken wegbrennen“, gespielt: alle Ranken fallen (ADR 0045)
    ['ruinen', (x) => {
      const p = ausflugsProbe(x, 0);
      return p?.art === 'disziplin' ? { gefallen: p.schwelle } : 'allein';
    }],
    ['bergsee'],
  ];
  for (const [ziel, ausfuehrung] of schritte) {
    const r = ausflugMit(s, drache.id, ziel, ausfuehrung);
    s = r.stand;
    bericht = r.bericht ?? bericht;
  }
  // zwei besondere Tage für die Grabung bei den Ruinen (einmal daneben, einmal richtig)
  for (let i = 0; i < 8 && besondereTage(s).uebrig < 2; i++) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

function kraemerDemo(): Demo {
  const { stand, bericht } = ausgebaut();
  let s = stand;
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 400);
  for (const g of gegenstandsAngebot(s)) s = versuche(s, (x) => kaufeGegenstand(x, g.id));
  const { ziel } = kraemerGesuch(s);
  const drache = eigeneDrachen(s).find((d) => pruefeAusflug(s, d.id, ziel) === null);
  if (!drache) return { stand: s, bericht };
  const r = ausflugMit(s, drache.id, ziel);
  return { stand: r.stand, bericht: r.bericht ?? bericht };
}

/** Wochen weiter, bis `fertig` gilt (höchstens `max`). */
function bisDahin(d: Demo, fertig: (s: Spielstand) => boolean, max = 12): Demo {
  let r = d;
  for (let i = 0; i < max && !fertig(r.stand); i++) r = woche(r.stand);
  return r;
}

function expeditionDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 3000);
  for (let i = 0; i < 2 && gebaeudeStufe(s, 'labor') < 2; i++) s = versuche(s, (x) => baueAus(x, 'labor'));
  s = versuche(s, (x) => baueAus(x, 'werkbank'));
  // nachgetragen: das Gerücht vom Wrack (im Spiel vom alten Fischer an der Küste); gekauft: Seil, Proviant, Laterne
  s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...new Set([...s.ausfluege.geruechte, 'wrack' as const])] } };
  for (const g of ['seil', 'proviant', 'laterne'] as const) s = versuche(s, (x) => kaufeGegenstand(x, g));
  // A: der erwachsene Drache mit der stärksten Bindung; er steigt ins Wrack und klettert an den Nordklippen
  const erwachsene = eigeneDrachen(s).filter((d) => d.status === 'stall' && lebensphase(d, s.woche) === 'adult').sort((a, b) => b.bindung - a.bindung);
  const a = erwachsene[0];
  if (!a) return { stand: s, bericht };
  ({ stand: s, bericht } = ausflugMit(s, a.id, 'kueste'));
  // Nordklippen, bis sie gelingen (jeder Versuch macht es leichter); dazwischen erholt sich A
  for (let versuch = 0; versuch < 5 && s.expeditionen.erlebt.nordklippen?.gelungen === undefined; versuch++) {
    ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => pruefeExpedition(x, 'nordklippen', a.id, 2) === null));
    const vorher = s;
    s = versuche(s, (x) => brecheAuf(x, 'nordklippen', a.id, 2));
    if (s === vorher) break;
    ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => !istUnterwegs(x, a.id)));
  }
  // Werkbank: den Schlüssel schmieden (an der Esse der erste Drache mit genug Odem); den Granat lässt der Stand liegen
  const schluessel = werkbank(s).rezepte.find((r) => r.id === 'schluessel');
  const esse = schluessel?.esseDrachen.find((d) => d.grund === null)?.drachenId;
  if (esse) s = versuche(s, (x) => fertige(x, 'schluessel', esse).stand);
  // Der Schlüssel öffnet die eiserne Truhe in den Ruinen: Messingrohr und das Gerücht vom Himmelsgletscher
  ({ stand: s, bericht } = ausflugMit(s, a.id, 'ruinen'));
  // Das vierblättrige Kleeblatt für A (nachgetragen ist nur die Szene: „Die Lichtung mit den Pilzen“ gewählt statt erwürfelt)
  s = versuche(s, (x) => waehleImAusflug({ ...x, zuwendung: { ...x.zuwendung, ausflug: { drachenId: a.id, ziel: 'wald', szene: 'wald-pilze', woche: x.woche } } }, 0).stand);
  // so, dass zur Halbzeit (in zwei Wochen) ein Festtag ist: Dann steht der abwesende Drache am Anschlagbrett
  ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => festtagInWoche(x.woche + 2) !== null, 8));
  // B bricht zu den Kristallhöhlen auf (drei Wochen); der Stand wählt einen Drachen, mit dem es gelingt. Gelingt es
  // keinem, kehrt erst einer erschöpft um (jeder Versuch macht es leichter), dann wird neu gewählt.
  const gelingt = (x: Spielstand, id: string) => bisDahin({ stand: brecheAuf(x, 'kristallhoehlen', id, 3), bericht: null }, (y) => !istUnterwegs(y, id), 4)
    .stand.expeditionen.erlebt.kristallhoehlen?.gelungen !== undefined;
  let b: (typeof erwachsene)[number] | undefined;
  for (let versuch = 0; versuch < 4 && !b; versuch++) {
    const kandidaten = eigeneDrachen(s).filter((d) => d.id !== a.id && pruefeExpedition(s, 'kristallhoehlen', d.id, 3) === null);
    b = kandidaten.find((d) => gelingt(s, d.id));
    const erster = kandidaten[0];
    if (b || !erster) break;
    s = brecheAuf(s, 'kristallhoehlen', erster.id, 3);
    ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => !istUnterwegs(x, erster.id)));
    ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => festtagInWoche(x.woche + 2) !== null, 8));
  }
  if (b) {
    s = brecheAuf(s, 'kristallhoehlen', b.id, 3);
    // eine Woche ist vorbei, der Brief von unterwegs kommt mit der nächsten
    ({ stand: s, bericht } = woche(s));
  }
  return { stand: s, bericht };
}

function wildfangDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 9000);
  for (let i = 0; i < 2; i++) s = versuche(s, (x) => baueAus(x, 'stall'));
  const a = eigeneDrachen(s).filter((d) => d.status === 'stall' && lebensphase(d, s.woche) === 'adult').sort((x, y) => y.bindung - x.bindung)[0];
  if (!a) return { stand: s, bericht };
  const trainiert = (x: Spielstand): Spielstand => {
    const d = x.drachen[a.id]!;
    return { ...x, drachen: { ...x.drachen, [a.id]: { ...d, erschoepfung: 0, entwicklung: { ...d.entwicklung, staerke: 1, geschwindigkeit: 1, ausdauer: 1, wendigkeit: 1 } } } };
  };
  s = {
    ...s, gestuet: { ...s.gestuet, ruf: Math.max(s.gestuet.ruf, 45) },
    ausfluege: { ...s.ausfluege, gegenstaende: [...new Set([...s.ausfluege.gegenstaende, 'seil' as const, 'proviant' as const, 'laterne' as const, 'fernrohr' as const])] },
    expeditionen: { ...s.expeditionen, erlebt: { ...s.expeditionen.erlebt, wildweiden: { versuche: 1, ersteWoche: s.woche, ersterDrache: a.id, gelungen: s.woche, guete: 'gelungen' } } },
  };
  for (let i = 0; i < 6 && s.expeditionen.erlebt.glutkluefte?.gelungen === undefined; i++) {
    ({ stand: s, bericht } = bisDahin({ stand: trainiert(s), bericht }, (x) => pruefeExpedition(trainiert(x), 'glutkluefte', a.id, 5) === null));
    const vorher = s;
    s = versuche(trainiert(s), (x) => brecheAuf(x, 'glutkluefte', a.id, 5));
    if (!istUnterwegs(s, a.id)) return { stand: vorher, bericht };
    ({ stand: s, bericht } = bisDahin({ stand: s, bericht }, (x) => !istUnterwegs(x, a.id)));
  }
  // Unbenannte Jungtiere sind inzwischen erwachsen und füllen den Stall: verkauft, damit eine Box für die nächste Reise frei ist
  for (const d of eigeneDrachen(s).filter((x) => !x.benannt)) s = versuche(s, (x) => verkaufeDrache(x, d.id).stand);
  return { stand: trainiert(s), bericht };
}

function probenDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  // nachgetragen: die Gerüchte (im Spiel aus dem Mosaik im Burghof bzw. der Landung im Nebel)
  const geruechte: GeruechtId[] = ['drachenreiter', 'burggraben', 'steinkreis'];
  s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...new Set([...s.ausfluege.geruechte, ...geruechte])] } };
  s = reich(s, 400);
  for (const g of ['laterne', 'proviant'] as const) s = versuche(s, (x) => kaufeGegenstand(x, g));
  // drei besondere Tage: Burgkeller, einmal daneben gegraben, einmal richtig
  for (let i = 0; i < 8 && besondereTage(s).uebrig < 3; i++) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

function hornDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  // nachgetragen: das Gerücht vom uralten Wilddrachen (im Spiel aus dem verlassenen Horst am Wolkenkamm)
  s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...new Set([...s.ausfluege.geruechte, 'wilddrache' as const])] } };
  s = reich(s, 400);
  s = versuche(s, (x) => kaufeGegenstand(x, 'proviant'));
  // drei besondere Tage übrig für das zweitägige Horn-Abenteuer; offene Starts unterwegs mitnehmen
  for (let i = 0; i < 8 && besondereTage(s).uebrig < 3; i++) {
    for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
    ({ stand: s, bericht } = woche(s));
  }
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

/** Festtag wie `festtag`, aber jeder Drache startet möglichst dort, wo ein Aushängeschild im Feld steht. */
function festtagGegenRivalen(s0: Spielstand): Spielstand {
  let s = s0;
  const f = festtagInWoche(s.woche);
  if (!f) return s;
  for (const d of eigeneDrachen(s)) {
    const moeglich = f.veranstaltungen.filter((x) => pruefeStart(s, x.id, d.id) === null);
    const v = moeglich.find((x) => aushaengeschilderImFeld(s.zufall.seed, x).length > 0) ?? moeglich[0];
    if (v) s = versuche(s, (x) => bereiteStartVor(x, v.id, d.id).stand);
  }
  for (const start of s.wettbewerb.offeneStarts.filter((x) => x.festtag === f.id)) {
    s = versuche(s, (x) => werteStartAus(x, start.id, start.fuehrung === 'selbst' ? 0.92 : 'coach').stand);
  }
  return s;
}

function rivalenDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 0.92).stand);
  const rivalenpost = (x: Spielstand) => x.post.some((b) => b.art === 'rivale');
  // weiter mit Festtagen (alle Starts ausgetragen) bis zu einem Festtag ab Jahr 2 mit einem Brief eines Rivalen
  for (let i = 0; i < 60; i++) {
    s = reich(s, 4000);
    const r = woche(s);
    s = r.stand;
    bericht = r.bericht;
    if (festtagInWoche(s.woche) && kalender(s.woche).jahr >= 2 && rivalenpost(s)
      && rivaleBegegnet(s, 'ammerland') && rivaleBegegnet(s, 'wolkenweid')) break;
    s = festtagGegenRivalen(s);
  }
  // Falls Ammerland, Wolkenweid oder das Aushängeschild des ersten Ergebnisses im letzten Festtag im Zufallslauf nicht auf dem Podest lief, nachtragen.
  const vId = s.wettbewerb.ergebnisse[0]?.veranstaltungId;
  const letzterFesttag = s.wettbewerb.ergebnisse.at(-1)?.festtag;
  const erstesErgebnis = s.wettbewerb.ergebnisse.find((e) => e.festtag === letzterFesttag && e.fuehrung === 'selbst')
    ?? s.wettbewerb.ergebnisse.at(-1);
  const letztesSchild = erstesErgebnis
    ? aushaengeschilderImFeld(s.zufall.seed, veranstaltung(erstesErgebnis.veranstaltungId))[0]?.rivale
    : undefined;
  const nachzutragen = ['ammerland', 'wolkenweid', ...(letztesSchild ? [letztesSchild] : [])] as const;
  for (const ziel of new Set(nachzutragen)) {
    if (rivaleBegegnet(s, ziel)) continue;
    s = merkeRivalenBegegnungen(s, [{
      rivale: ziel, anlass: 'podest', woche: Math.max(1, s.woche - 2),
      ...(vId ? { veranstaltungId: vId } : {}),
      ...(eigeneDrachen(s)[0] ? { unser: eigeneDrachen(s)[0]!.rufname } : {}),
    }]).stand;
  }
  for (const b of s.post) if (!b.gelesen && b.art !== 'rivale') s = markiereGelesen(s, b.id);
  const f = festtagInWoche(s.woche);
  if (f) {
    const d = stallDrachen(s).find((x) => f.veranstaltungen.some((v) => pruefeStart(s, v.id, x.id) === null));
    const v = d ? f.veranstaltungen.find((x) => pruefeStart(s, x.id, d.id) === null) : undefined;
    if (d && v) s = versuche(s, (x) => bereiteStartVor(x, v.id, d.id, { fuehrung: 'selbst' }).stand);
  }
  return { stand: s, bericht };
}

function hoffestDemo(): Demo {
  const { stand } = rivalenDemo();
  let s = richteFestAus({ ...stand, gestuet: { ...stand.gestuet, geld: 6000, ruf: Math.max(stand.gestuet.ruf, 30) } }, {
    stufe: 'mittel', art: 'zielschiessen', gaeste: ['ammerland', 'wolkenweid'],
  });
  let bericht: Zeitraumbericht | null = null;
  while (s.woche < s.eigenesFest!.woche) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

function zuchttauschDemo(): Demo {
  const { stand, bericht } = rivalenDemo();
  let s = mitVerhaeltnis(mitVerhaeltnis(stand, 'ammerland', VERHAELTNIS_STUFE.befreundet.ab), 'wolkenweid', VERHAELTNIS_STUFE.geschaetzt.ab);
  for (const m of stuten(s)) {
    const r = gelege(s, m, ['eigen', 'deckrued']);
    s = r.stand;
    if (r.eier.length > 0) break;
  }
  return { stand: s, bericht };
}

/** Spielt weiter, bis ein Gast da ist: ein Züchter oder (`dorf`) die Dorfkinder. */
function besuchDemo(dorf: boolean): Demo {
  let { stand: s, bericht } = rivalenDemo();
  for (let i = 0; i < 240; i++) {
    const b = besuchInfo(s);
    if (b?.status === 'offen' && (b.rivale === null) === dorf) break;
    ({ stand: s, bericht } = woche(s));
  }
  return { stand: s, bericht };
}

function besuchMomentDemo(): Demo {
  const { stand, bericht } = besuchDemo(true);
  const wahl = besuchInfo(stand)?.kandidaten.find((k) => k.grund === null);
  return { stand: wahl ? zeigeBesuch(stand, wahl.drachenId) : stand, bericht };
}

/** Ein Szenario nach so vielen Wochen; `vor` ändert den Start (etwa ein schon erreichtes Ziel). */
function szenarioDemo(szenario: SzenarioId, vor: (s: Spielstand) => Spielstand, wochen: number): Demo {
  let s = vor(neuesSpiel(SZENARIEN[szenario].weltsamen, { gestuetName: 'Aschenhorst', gruender: { weg: 'szenario', szenario } }));
  let bericht: Demo['bericht'] = null;
  for (let i = 0; i < wochen; i++) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

function kontorDemo(): Demo {
  let { stand: s, bericht } = rivalenDemo();
  // Genau ein Rivale ohne Akte (vier bekannt inkl. Kaltfurt, einer unbekannt; nachgetragen).
  const ohne = (id: RivaleId): Spielstand => {
    const def = RIVALEN.find((r) => r.id === id)!;
    const mitIhm = (vId: string) => feldBesetzung(s.zufall.seed, veranstaltung(vId)).some((x) => x.rivale === def);
    const { [id]: _weg, ...restBegegnet } = s.rivalen.begegnet;
    return {
      ...s,
      wettbewerb: {
        ...s.wettbewerb,
        ergebnisse: s.wettbewerb.ergebnisse.filter((e) => e.ligakampf?.gegner.rivale !== id && !mitIhm(e.veranstaltungId)),
      },
      zucht: {
        ...s.zucht,
        deckakte: s.zucht.deckakte.filter((a) => {
          const v = s.drachen[a.vater] ?? deckruedAusKatalog(s.zufall.seed, a.vater);
          return !v?.herkunftGestuet || rivaleVon(v.herkunftGestuet) !== id;
        }),
      },
      ...(s.rivalen ? { rivalen: { begegnet: restBegegnet } } : {}),
    };
  };
  if (RIVALEN_MIT_GESICHT.every((id) => rivaleBegegnet(s, id))) {
    const kandidat = RIVALEN_MIT_GESICHT
      .filter((id) => id !== 'kaltfurt')
      .map((id) => ohne(id))
      .filter((x) => RIVALEN_MIT_GESICHT.filter((id) => rivaleBegegnet(x, id)).length === RIVALEN_MIT_GESICHT.length - 1)
      .sort((a, b) => b.wettbewerb.ergebnisse.length - a.wettbewerb.ergebnisse.length)[0];
    if (kandidat) s = kandidat;
  }
  const vId = s.wettbewerb.ergebnisse[0]?.veranstaltungId;
  for (const id of ['kaltfurt', ...RIVALEN_MIT_GESICHT.filter((x) => x !== 'kaltfurt')] as const) {
    if (RIVALEN_MIT_GESICHT.filter((x) => rivaleBegegnet(s, x)).length >= RIVALEN_MIT_GESICHT.length - 1) break;
    if (!rivaleBegegnet(s, id)) {
      s = merkeRivalenBegegnungen(s, [{
        rivale: id, anlass: id === 'glutgrund' ? 'zweikampf' : 'podest', woche: Math.max(1, s.woche - 2),
        ...(vId ? { veranstaltungId: vId } : {}),
        ...(eigeneDrachen(s)[0] ? { unser: eigeneDrachen(s)[0]!.rufname } : {}),
      }]).stand;
    }
  }
  s = reich(s, 8000);
  // Lehrauftrag am Großen Flugparcours
  for (const g of ['flugparcours', 'flugparcours'] as const) s = versuche(s, (x) => baueAus(x, g));
  s = lehre(s, 'flugjockey-wendel').stand;
  // nachgetragen: die Gerüchte vom Wrack (Schatzsuche, das Seil fehlt), von den Kristallhöhlen und vom Himmelsgletscher
  const geruechte: GeruechtId[] = ['wrack', 'kristallhoehlen', 'gletscher'];
  s = { ...s, ausfluege: { ...s.ausfluege, geruechte: [...new Set([...s.ausfluege.geruechte, ...geruechte])] } };
  for (const g of ['laterne', 'proviant'] as const) s = versuche(s, (x) => kaufeGegenstand(x, g));
  const reisender = eigeneDrachen(s).find((d) => pruefeExpedition(s, 'kristallhoehlen', d.id, 3) === null && !s.wettbewerb.offeneStarts.some((x) => x.drachenId === d.id));
  if (reisender) s = versuche(s, (x) => brecheAuf(x, 'kristallhoehlen', reisender.id, 3));
  return { stand: s, bericht };
}

/** Ligakampf einer Liga am heutigen Festtag (`null` ohne Spieltag bzw. am Turniertag). */
function ligakampfHeute(s: Spielstand, liga: Liga): Veranstaltung | null {
  return festtagInWoche(s.woche)?.veranstaltungen.find((v) => v.disziplin === 'kampf' && v.liga === liga && v.modus === 'liga') ?? null;
}

function turnierDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 9000);
  s = versuche(s, (x) => stellePersonalEin(x, 'arenameister-bruno'));
  for (const g of ['kampfring', 'kampfring'] as const) s = versuche(s, (x) => baueAus(x, g));
  let glut = stallDrachen(s).find((d) => standardArtVon(d.artanteile) === 'glutdrache')?.id;
  if (glut) {
    s = versuche(s, (x) => beginneLehrauftrag(x, 'arenameister-bruno', glut!, 'ruhigesAuge'));
    for (let i = 0; i < 40; i++) {
      const f = festtagInWoche(s.woche);
      if (f && kalender(s.woche).jahr >= 2 && f.veranstaltungen.some((v) => v.modus === 'turnier')) break;
      const vLiga = ligakampfHeute(s, 'dorf');
      if (vLiga) {
        const kaempfer = [glut, ...stallDrachen(s).map((d) => d.id)].find((id) => pruefeStart(s, vLiga.id, id) === null);
        if (kaempfer) {
          s = versuche(s, (x) => bereiteStartVor(x, vLiga.id, kaempfer, { fuehrung: 'selbst' }).stand);
          const st = s.wettbewerb.offeneStarts.find((x) => x.veranstaltungId === vLiga.id);
          if (st) s = versuche(s, (x) => werteStartAus(x, st.id, i % 2 === 0 ? 0.92 : 0.6).stand);
        }
      }
      const r = woche(reich(s, 4000));
      s = benenne(r.stand);
      bericht = r.bericht;
      for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
    }
    const turnierV = festtagInWoche(s.woche)?.veranstaltungen.find((v) => v.modus === 'turnier' && v.liga === 'dorf');
    const kaempfer = turnierV ? [glut, ...stallDrachen(s).map((d) => d.id)].find((id) => pruefeStart(s, turnierV.id, id) === null) : undefined;
    if (turnierV && kaempfer) s = versuche(s, (x) => bereiteStartVor(x, turnierV.id, kaempfer, { fuehrung: 'selbst' }).stand);
  }
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

function kampfDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  s = reich(s, 9000);
  s = versuche(s, (x) => stellePersonalEin(x, 'arenameister-bruno'));
  for (const g of ['kampfring', 'kampfring'] as const) s = versuche(s, (x) => baueAus(x, g));
  let glut = stallDrachen(s).find((d) => standardArtVon(d.artanteile) === 'glutdrache')?.id;
  if (!glut) {
    const a = angebotDerArt(s, 'glutdrache')[0];
    if (a) s = benenne(versuche(s, (x) => kaufeDrache(x, a.id)));
    glut = stallDrachen(s).find((d) => standardArtVon(d.artanteile) === 'glutdrache')?.id;
  }
  if (glut) {
    const id = glut;
    s = versuche(s, (x) => beginneLehrauftrag(x, 'arenameister-bruno', id, 'ruhigesAuge'));
    // Eine Jahreszeit lang lehrt der Arenameister; nebenher übt der Drache den Rammstoß an besonderen Tagen
    for (let i = 0; i < LEHRAUFTRAG.wochen + 8; i++) {
      for (let k = 0; k < 3 && pruefeTechnik(s, id, 'rammstoss') === null; k++) s = versuche(s, (x) => uebeTechnik(x, id, 'rammstoss').stand);
      if (lehrauftraege(s).length === 0 && (s.drachen[id]?.techniken?.['rammstoss'] ?? 0) >= 3) break;
      const r = woche(reich(s, 3000));
      s = benenne(r.stand);
      bericht = r.bericht;
      for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
    }
    // Saison der Dorfliga der Kampfliga: kämpfen, bis der nächste Gegner ein Rivale mit Züchter ist
    let gekaempft = 0;
    for (let tag = 0; tag < 20; tag++) {
      ({ stand: s, bericht } = bisFesttag(s));
      const v = ligakampfHeute(s, 'dorf');
      if (!v) continue;
      const gegner = ligaGegner(s.zufall.seed, v);
      // Der Glutdrache mit dem Ruhigen Auge kämpft; ist er geschont, ein anderer Glutdrache.
      const glutdrachen = [id, ...stallDrachen(s).filter((d) => d.id !== id && standardArtVon(d.artanteile) === 'glutdrache').map((d) => d.id)];
      const kaempfer = glutdrachen.find((k) => pruefeStart(s, v.id, k) === null);
      if (!kaempfer) continue;
      if (gekaempft >= 3 && RIVALEN_MIT_GESICHT.includes(gegner.rivale) && kaempfer === id) {
        s = versuche(s, (x) => bereiteStartVor(x, v.id, kaempfer, { fuehrung: 'selbst' }).stand);
        break;
      }
      s = versuche(s, (x) => bereiteStartVor(x, v.id, kaempfer, { fuehrung: 'selbst' }).stand);
      const start = s.wettbewerb.offeneStarts.find((x) => x.veranstaltungId === v.id);
      // mal bestmöglich, mal mittelmäßig geführt: so steht das Gestüt eher im Mittelfeld
      if (start) s = versuche(s, (x) => werteStartAus(x, start.id, gekaempft % 2 === 0 ? 1 : 0.5).stand);
      gekaempft++;
    }
  }
  // Ein anderer Drache ist geschont (nachgetragen: die Blessur aus einem früheren Kampf)
  const anderer = stallDrachen(s).find((d) => d.id !== glut && lebensphase(d, s.woche) === 'adult');
  if (anderer) s = { ...s, drachen: { ...s.drachen, [anderer.id]: mitBlessur(anderer, s.woche - 1, s.woche + 2, 'im Dorfkampf') } };
  for (const b of s.post.slice(0, -3)) if (!b.gelesen) s = markiereGelesen(s, b.id);
  return { stand: s, bericht };
}

/** Vorführstand `auftraege` (ADR 0035): angenommener Lieferauftrag mit passendem Drachen an der Pinnwand, offener Lieferauftrag, offene Deckanfrage und 1 freies Deckrecht. */
function auftraegeDemo(): Demo {
  let { stand: s, bericht } = kontorDemo();
  const drachen = stallDrachen(s).filter((d) => !istUnterwegs(s, d.id) && lebensphase(d, s.woche) !== 'schluepfling');
  const passend = drachen[0]!;
  const maennchen = drachen.find((d) => d.geschlecht === 'maennlich' && istZuchtreif(d, s.woche)) ?? passend;
  const st = auftraegeVon(s);
  const graefin = AUFTRAGGEBER.find((a) => a.id === 'graefin')!;
  const baumeister = AUFTRAGGEBER.find((a) => a.id === 'baumeister')!;
  const alma = DECK_ANFRAGER.find((a) => a.id === 'birkengrund')!;
  const briefAng = `B${s.woche}-A1`;
  const briefOff = `B${s.woche}-A2`;
  const briefDeck = `B${s.woche}-DK1`;
  const angenommen: Lieferauftrag = {
    id: 'A101', briefId: briefAng, kunde: graefin.name, ort: graefin.ort,
    drachenArt: null, wuensche: [{ art: 'geschlecht', wert: passend.geschlecht }],
    lohn: { gold: 160, ruf: 3, dreingabe: { art: 'deckrecht' } },
    gestelltWoche: Math.max(0, s.woche - 2), angebotBisWoche: s.woche + 4, fristWoche: s.woche + 16, status: 'angenommen',
  };
  const offen: Lieferauftrag = {
    id: 'A102', briefId: briefOff, kunde: baumeister.name, ort: baumeister.ort,
    drachenArt: 'glutdrache', wuensche: [{ art: 'farbe', wert: 'rot' }],
    lohn: { gold: 180, ruf: 3, dreingabe: { art: 'ei', spielArt: 'glutdrache' } },
    gestelltWoche: s.woche, angebotBisWoche: s.woche + 6, fristWoche: s.woche + 20, status: 'offen',
  };
  const deck: Deckanfrage = {
    id: 'DK101', briefId: briefDeck, anfrager: alma.name, gestuet: alma.gestuet,
    drachenId: maennchen.id, gebuehr: 120, gestelltWoche: s.woche, angebotBisWoche: s.woche + 3, status: 'offen',
  };
  s = {
    ...s,
    post: [
      ...s.post,
      {
        id: briefAng, woche: angenommen.gestelltWoche, ton: 'alltag', absender: `${angenommen.kunde} (${angenommen.ort})`,
        betreff: `Lieferauftrag von ${angenommen.kunde}`, art: 'auftrag', gelesen: true, auftragId: angenommen.id,
        text: `${graefin.anlass}\n\n${graefin.gruss}\n${graefin.name}`, aufnahmen: aufnahmen(sprichAuftrag(graefin)),
      },
      {
        id: briefOff, woche: s.woche, ton: 'alltag', absender: `${offen.kunde} (${offen.ort})`,
        betreff: `Lieferauftrag von ${offen.kunde}`, art: 'auftrag', gelesen: false, auftragId: offen.id,
        text: `${baumeister.anlass}\n\n${baumeister.gruss}\n${baumeister.name}`, aufnahmen: aufnahmen(sprichAuftrag(baumeister)),
      },
      {
        id: briefDeck, woche: s.woche, ton: 'alltag', absender: `${deck.anfrager} (${deck.gestuet})`,
        betreff: `Deckanfrage für ${maennchen.rufname}`, art: 'deckanfrage', gelesen: false, drachenId: maennchen.id, deckanfrageId: deck.id,
        text: `Dein ${maennchen.rufname} hat sich in der Gegend einen Namen gemacht. Dürften wir ihn für eine Woche ${beiGestuet(alma.gestuet)} zum Decken ausleihen?\n\nAls Deckgebühr bieten wir ${deck.gebuehr} Gold.\n\n${alma.gruss}\n${alma.name}, ${alma.gestuet}`,
        aufnahmen: aufnahmen(sprichDeckanfrage(alma)),
      },
    ],
    auftraege: {
      ...st,
      lieferauftraege: [...st.lieferauftraege, angenommen, offen],
      deckanfragen: [...st.deckanfragen, deck],
      deckrechte: Math.max(1, st.deckrechte),
      naechsteId: Math.max(st.naechsteId, 105),
    },
  };
  return { stand: s, bericht };
}

/**
 * Vorführstand `grauschwinge` (ADR 0032): unmittelbar vor dem Finale gegen den Skelettdrachen Grauschwinge in der Gruft
 * unter den Ruinen. Alle sechs äußeren Bannstücke 1–6 sind geborgen und an der Werkbank gelöst (in der Nische zu sehen;
 * Sockel 7 noch leer), das Gerücht „Grauschwinges Gruft“ ist offen, drei besondere Tage sind frei. Nach dem Sieg
 * verwandelt sich die Nische im Trophäenzimmer in die „Halle des Wächters“.
 */
function grauschwingeDemo(): Demo {
  let { stand: s, bericht } = ausgebaut();
  for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, 'coach').stand);
  const erster = eigeneDrachen(s)[0]?.id ?? 'D1';
  for (const id of [
    'wilddrachenhorn', 'bannstueckGlocke', 'bannstueckLaterne', 'bannstueckWindharfe',
    'bannstueckHandschuh', 'bannstueckNamensband', 'bannstueckSteinei',
  ] as const) {
    s = nimmFundstueckAuf(s, id, erster).stand;
  }
  const geloestEintrag = { woche: Math.max(1, s.woche - 1), drachenId: erster };
  s = {
    ...s,
    gebaeude: { ...s.gebaeude, labor: 2, werkbank: 1 },
    werkbank: {
      gefertigt: {
        glockenKloeppel: geloestEintrag,
        laterneEntzuenden: geloestEintrag,
        windharfeStimmen: geloestEintrag,
        handschuhWaermen: geloestEintrag,
        namensbandPolieren: geloestEintrag,
        steineiWaermen: geloestEintrag,
      },
    },
    ausfluege: {
      ...s.ausfluege,
      erlebt: {
        ...s.ausfluege.erlebt,
        'gewoelbe-halle': { anzahl: 1, ersteWoche: Math.max(1, s.woche - 1), ersterDrache: erster, gewaehlt: [0], abgeschlossen: Math.max(1, s.woche - 1) },
      },
      geruechte: [...new Set([...s.ausfluege.geruechte, 'gruft' as GeruechtId])],
    },
  };
  for (let i = 0; i < 8 && besondereTage(s).uebrig < 3; i++) ({ stand: s, bericht } = woche(s));
  return { stand: s, bericht };
}

export const DEMOS: Readonly<Record<DemoName, () => Demo>> = {
  start, schlupf, kinderstube, erwachsen, ausgebaut, zucht: zuchtVorfuehrung, jungtiere, lindwurm, zielschiessen, trainingsplatz: trainingsplatzDemo,
  schiessmeisterschaft: () => bisMeisterschaft(zielschiessen(), 'zielschiessen'), schaumeisterschaft: () => bisMeisterschaft(ausgebaut(), 'schau'),
  rennmeisterschaft: () => bisMeisterschaft(lindwurm(), 'rennen'),
  trophaeenzimmer: trophaeenzimmerDemo, abenteuer: abenteuerDemo, proben: probenDemo, horn: hornDemo, grauschwinge: grauschwingeDemo,
  expedition: expeditionDemo, wildfang: wildfangDemo, rivalen: rivalenDemo, kampf: kampfDemo, turnier: turnierDemo,
  himmelsdrache, kontor: kontorDemo, auftraege: auftraegeDemo, hoffest: hoffestDemo, zuchttausch: zuchttauschDemo, besuch: () => besuchDemo(false), besuchDorf: () => besuchDemo(true), besuchMoment: besuchMomentDemo, kraemer: kraemerDemo,
  szenario: () => szenarioDemo('maerchengeweih', (s) => s, 5), szenarioVerfehlt: () => szenarioDemo('schleife', (s) => s, 24),
  szenarioGeschafft: () => szenarioDemo('vertrauen', (s) => ({ ...s, drachen: { ...s.drachen, D1: { ...s.drachen.D1!, bindung: 60 } } }), 3),
};

/**
 * Nur für Aufnahmen (`?trophaeen=viele`): ein Trophäenschrank voller Stücke aller Ligen und Disziplinen, dazu eine
 * Ehrung der Jahreswertung, zwei Ligapokale der Kampfliga und ein anerkannter Farbschlag – mehr als ins Regal passen.
 */
export function mitVielenTrophaeen(stand: Spielstand): Spielstand {
  const drachen = Object.keys(stand.drachen);
  const ergebnisse: StartErgebnis[] = [];
  let n = 0;
  for (const [i, liga] of (['dorf', 'regional', 'koeniglich'] as const).entries()) {
    for (const disziplin of DISZIPLINEN) {
      for (const platz of [1, 1, 2, 3, 3, 3].slice(0, 6 - i * 2)) {
        n++;
        ergebnisse.push({
          startId: `T${n}`, veranstaltungId: `trophaee-${n}`, veranstaltung: `Festtag ${n}`, liga, disziplin, festtag: `trophaee-${n}`,
          meisterschaft: false, fuehrung: 'personal', drachenId: drachen[n % drachen.length] ?? 'D1', woche: n % 24, p: 0.5, quelleP: 'coach',
          ergebnis: 50, platz, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
        });
      }
    }
  }
  // Meistertitel (Spieltest 2, Nr. 26): je Disziplin der kleine Pokal der Dorfliga, dazu der große der Regional- und der
  // Königlichen Liga
  const meister = [...DISZIPLINEN.map((d) => ['dorf', d] as const), ['regional', 'schau'] as const, ['koeniglich', 'rennen'] as const];
  for (const [liga, disziplin] of meister) {
    n++;
    ergebnisse.push({
      startId: `T${n}`, veranstaltungId: `trophaee-${n}`, veranstaltung: `${DISZIPLIN[disziplin].meisterschaft} ${n}`, liga, disziplin, festtag: `trophaee-${n}`,
      meisterschaft: true, fuehrung: 'personal', drachenId: drachen[n % drachen.length] ?? 'D1', woche: Math.min(absoluteWoche(1, meisterschaftsWoche(disziplin)), stand.woche - 1), p: 0.5, quelleP: 'coach',
      ergebnis: 50, platz: 1, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
    });
  }
  // Turnierpokale des Kampfturniers zur Kampfmeisterschaft (ADR 0034): Dorf normal, Regional und Königlich groß
  for (const liga of ['dorf', 'regional', 'koeniglich'] as const) {
    n++;
    ergebnisse.push({
      startId: `T${n}`, veranstaltungId: `trophaee-turnier-${liga}`, veranstaltung: `${DISZIPLIN.kampf.meisterschaft} ${liga}`, liga, disziplin: 'kampf',
      festtag: `trophaee-turnier-${liga}`, meisterschaft: true, fuehrung: 'selbst', drachenId: drachen[n % drachen.length] ?? 'D1',
      woche: Math.min(absoluteWoche(1, meisterschaftsWoche('kampf')), stand.woche - 1), p: 0.85, quelleP: 'spieler', ergebnis: 112, platz: 1, teilnehmer: 8, rangliste: [], preisgeld: 0, rufAenderung: 0, erfahrung: 0,
      turnier: { teilnehmer: [], spiele: [] },
    });
  }
  return {
    ...stand,
    wettbewerb: {
      ...stand.wettbewerb,
      ergebnisse: [...stand.wettbewerb.ergebnisse, ...ergebnisse],
      ehrungen: [
        ...stand.wettbewerb.ehrungen, { jahr: 1, liga: 'regional', disziplin: 'rennen', rang: 1, punkte: 40, preisgeld: 400, ruf: 1 },
        // Ligapokale der Kampfliga (ADR 0033): der königliche groß, der der Dorfliga normal
        { jahr: 1, liga: 'koeniglich', disziplin: 'kampf', rang: 1, punkte: 12, preisgeld: 600, ruf: 1 },
        { jahr: 1, liga: 'dorf', disziplin: 'kampf', rang: 1, punkte: 12, preisgeld: 200, ruf: 1 },
      ],
    },
    zucht: {
      ...stand.zucht,
      farbschlaege: [...stand.zucht.farbschlaege, {
        id: 'trophaee-farbschlag', name: 'Mondweiß', art: 'glutdrache', locus: 'ALB', allel: 'a', auspraegung: 'Albino', woche: 12, tiere: [],
      }],
    },
  };
}

/**
 * Nur für Aufnahmen (`?saison=ende`, zum Vorführstand `kampf`): spielt die Saison der Dorfliga zu Ende – der Glutdrache
 * kämpft an jedem übrigen Spieltag selbst und bestmöglich – und die Woche der Ehrung durch. Danach stehen die Jahreswertung
 * mit der fertigen Tabelle, der Brief des Verbands und (als Erster) der Ligapokal im Trophäenzimmer.
 */
function mitSaisonende(stand: Spielstand): Spielstand {
  let s = stand;
  const jahr = kalender(s.woche).jahr;
  for (let i = 0; i < 30 && kalender(s.woche).jahr === jahr; i++) {
    for (const st of s.wettbewerb.offeneStarts) s = versuche(s, (x) => werteStartAus(x, st.id, st.fuehrung === 'selbst' ? 1 : 'coach').stand);
    const v = ligakampfHeute(s, 'dorf');
    const kaempfer = stallDrachen(s).filter((d) => standardArtVon(d.artanteile) === 'glutdrache').map((d) => d.id);
    if (v && !s.wettbewerb.ergebnisse.some((e) => e.veranstaltungId === v.id)) {
      const id = kaempfer.find((k) => pruefeStart(s, v.id, k) === null);
      if (id) {
        s = versuche(s, (x) => bereiteStartVor(x, v.id, id, { fuehrung: 'selbst' }).stand);
        const start = s.wettbewerb.offeneStarts.find((x) => x.veranstaltungId === v.id);
        if (start) s = versuche(s, (x) => werteStartAus(x, start.id, 1).stand);
      }
    }
    s = benenne(woche(reich(s, 3000)).stand);
  }
  return s;
}

/**
 * Verschiebt `stand.woche` auf `zielWoche` und zieht alle relativen Zeitpunkte (Schlupf, Eier, Zucht, Blessuren) um
 * denselben Versatz mit, sodass `?woche=<n>` nur die Jahreszeit wechselt und keinen Drachen verjüngt (H1).
 */
function verschiebeWoche(stand: Spielstand, zielWoche: number): Spielstand {
  const delta = zielWoche - stand.woche;
  if (delta === 0) return stand;
  const schiebe = (n: number | null): number | null => (n === null ? null : n + delta);
  const schiebeDrache = <T extends Spielstand['drachen'][string]>(d: T): T => ({
    ...d,
    geschluepft: d.geschluepft + delta,
    letzteVerpaarung: schiebe(d.letzteVerpaarung),
    letztesGelege: schiebe(d.letztesGelege),
    ...(d.blessur ? { blessur: { ...d.blessur, seit: d.blessur.seit + delta, bis: d.blessur.bis + delta } } : {}),
  });
  const schiebeEi = <T extends Spielstand['eier'][string]>(e: T): T => ({
    ...e,
    gelegt: e.gelegt + delta,
    brutBeginn: schiebe(e.brutBeginn),
    schlupfWoche: schiebe(e.schlupfWoche),
  });
  return {
    ...stand,
    woche: zielWoche,
    drachen: Object.fromEntries(Object.entries(stand.drachen).map(([id, d]) => [id, schiebeDrache(d)])),
    markt: {
      ...stand.markt,
      aufgefrischt: stand.markt.aufgefrischt + delta,
      angebot: stand.markt.angebot.map((a) => ({ ...a, drache: schiebeDrache(a.drache) })),
    },
    eier: Object.fromEntries(Object.entries(stand.eier).map(([id, e]) => [id, schiebeEi(e)])),
    zucht: {
      ...stand.zucht,
      halterEier: stand.zucht.halterEier.map((h) => ({
        ...h,
        abgegeben: h.abgegeben + delta,
        schlupfWoche: h.schlupfWoche + delta,
        ei: schiebeEi(h.ei),
      })),
    },
  };
}

/**
 * Wendet die Adressschalter der Vorführstände auf einen Spielstand an (nur für Aufnahmen und Tests, App-Regel 9):
 * `?woche=<n>`, `?stufen=labor:1,stall:2`, `?gold=0`, `?ruhestand=D1`, `?ruhestandsreif=D3`, `?geraete=keine|…`, `?trophaeen=viele|champion`,
 * `?saison=ende`, `?ausflug=D1:ruinen`.
 */
export function mitAdresse(stand0: Spielstand, params: URLSearchParams): Spielstand {
  let stand = stand0;
  // Datum verschieben (Jahreszeiten), `?woche=<n>`
  const roh = params.get('woche');
  const w = roh === null ? Number.NaN : Number(roh);
  if (Number.isInteger(w) && w >= 0) stand = verschiebeWoche(stand, w);
  // Ausbaustufen setzen, `?stufen=labor:1,stall:2`
  for (const teil of (params.get('stufen') ?? '').split(',').filter(Boolean)) {
    const [g, n] = teil.split(':');
    if (g && g in stand.gebaeude && Number(n) >= 1) stand = { ...stand, gebaeude: { ...stand.gebaeude, [g]: Number(n) } };
  }
  // Kassenstand setzen, `?gold=0` (z. B. angeschriebenes Nenngeld bei leerer Truhe)
  const gold = Number(params.get('gold') ?? Number.NaN);
  if (Number.isFinite(gold) && gold >= 0) stand = { ...stand, gestuet: { ...stand.gestuet, geld: gold } };
  // Drachen in den Ruhestand schicken, `?ruhestand=D1` (Sonnenwiese, Boxansicht auf der Wiese)
  for (const id of (params.get('ruhestand') ?? '').split(',').filter(Boolean)) {
    const d = stand.drachen[id];
    if (d) stand = { ...stand, drachen: { ...stand.drachen, [id]: { ...d, status: 'ruhestand' } } };
  }
  // Drachen so alt machen, dass sie in den Ruhestand dürfen, `?ruhestandsreif=D3` (Rückfrage davor)
  for (const id of (params.get('ruhestandsreif') ?? '').split(',').filter(Boolean)) {
    const d = stand.drachen[id];
    if (d) stand = { ...stand, drachen: { ...stand.drachen, [id]: { ...d, geschluepft: stand.woche - LEBEN.ruhestandAbJahre * WOCHEN_JE_JAHR } } };
  }
  // Geräte setzen, `?geraete=keine` bzw. `?geraete=schierlampe,pigmentprisma` (Ei-Fenster ohne Geräte …)
  const geraete = params.get('geraete');
  if (geraete !== null) stand = { ...stand, geraete: geraete === 'keine' ? [] : (geraete.split(',').filter((g) => g in GERAETE) as GeraetId[]) };
  // Voller Trophäenschrank, `?trophaeen=viele` (Regal und Trophäenfenster)
  if (params.get('trophaeen') === 'viele') stand = mitVielenTrophaeen(stand);
  // Dritte gewonnene Meisterschaft des ersten eigenen Drachen, `?trophaeen=champion` (Preisverleihung, Steckbrief)
  if (params.get('trophaeen') === 'champion') stand = mitChampion(stand);
  // Saison der Kampfliga zu Ende gespielt, `?saison=ende` (Jahresende mit Tabelle und Ligapokal)
  if (params.get('saison') === 'ende') stand = mitSaisonende(stand);
  // Ausflug beginnen, `?ausflug=D1:ruinen` (optional `:szeneId` für Probebilder einer festen Szene)
  const [ausflugDrache, ausflugZiel, ausflugSzene] = (params.get('ausflug') ?? '').split(':');
  if (ausflugDrache && ausflugZiel) {
    try {
      stand = beginneAusflug(stand, ausflugDrache, ausflugZiel).stand;
      if (ausflugSzene && stand.zuwendung.ausflug) {
        stand = { ...stand, zuwendung: { ...stand.zuwendung, ausflug: { ...stand.zuwendung.ausflug, szene: ausflugSzene } } };
      }
    } catch (e) {
      console.error(e);
    }
  }
  return stand;
}
