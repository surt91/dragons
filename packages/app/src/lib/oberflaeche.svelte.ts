/**
 * Zustand der Oberfläche (Svelte 5): offene Fenster (Stapel), Statuszeile, Hotspot-Hervorhebung, Editor,
 * „die Zeit läuft“ und der Ablauf eines Spielerzugs: „Weiter“ → Halt-Fenster (Bericht und Anlässe) → zum Anlass.
 * Spielregeln stehen im Kern, der Spielstand in spiel.svelte.ts.
 */
import {
  type Ausfuehrung, type Brief, type Halt, type RivaleId, type RivalenErstbegegnung, laufenderAusflug, offenerSelbstStart, preiseAmFesttag,
  pruefeWeiter, ungelesenePost, verpaareDrachen, werteStartAus, werteTurnierRundeAus, zuschauStarts,
} from '@drachen/kern';
import { type Aktion, type FensterAuftrag, type RaumId, type SteckbriefReiter, bleibtVerdecktStehen, danebenSchliesst, fensterSchluessel, haeltAuf, wegklickbar } from './fenster.ts';
import { haltZiel, rueckfragen } from './halte.ts';
import { type Blaetterrichtung, blaetterziele } from './blaettern.ts';
import { navigation, raumDerRoute } from './navigation.svelte.ts';
import { gestenText } from './gesten.ts';
import { spiel } from './spiel.svelte.ts';
import { bewegungReduziert, einstellungen } from './einstellungen.svelte.ts';
import { klang } from './klang.ts';

/** Ein ungespeicherter Entwurf in einem Fenster (`meldeEntwurf`). */
interface Entwurf {
  readonly schluessel: string;
  /** Weicht der Inhalt gerade vom Anfang ab? */
  readonly geaendert: () => boolean;
  /** Was mit dem Verwerfen geschieht, ein Satz für die Rückfrage. */
  readonly folge: () => string;
}

/** Was ein vom Personal geführter Start ergab: im Turnier vielleicht die nächste Runde, dazu Bindungsmomente (Briefe). */
export interface Personalausgang {
  readonly weiter: boolean;
  readonly momente: readonly string[];
}

class Oberflaeche {
  /** Offene Fenster, oberstes zuletzt. */
  fenster = $state.raw<FensterAuftrag[]>([]);
  /** Text der Statuszeile beim Überfahren bzw. Fokussieren; `null` = Meldung des Raums bzw. nächster Anlass. */
  status = $state<string | null>(null);
  /** Alle Hotspots hervorheben (Taste H). */
  hotspotsZeigen = $state(false);
  /** Die Woche läuft gerade (Sanduhr). */
  beschaeftigt = $state(false);
  /** Editor-Modus der Bühne (nur Entwicklung, `?editor`). */
  editor = $state(false);
  /** Rivalen aus dem laufenden Festtag, deren Vorstellungs-Szene am Ende unter Ergebnis/Preisverleihung erscheint. */
  private wartendeVorstellungen: RivaleId[] = [];
  /** Schließen-Logik der aufgebauten Fenster (`meldeSchliessweg`); sie gilt nur, solange ihr Fenster oben liegt. */
  private schliesswege: readonly { readonly schluessel: string; readonly schliessen: () => void }[] = [];
  /**
   * Schlüssel der noch offenen Fenster, die ein gerade beendeter Festtag geöffnet hat (`schliesseFesttagAb`). Sie halten auf
   * wie `HAELT_AUF`, aber nur dieses eine Mal: Ein Ergebnis, das der Spieler später nachschlägt, sperrt nichts.
   */
  private festtagsfenster = $state<readonly string[]>([]);
  /** Schlüssel des Fensters, dessen Inhalt den ganzen Bildschirm füllt (`meldeFuellend`). */
  private fuellendes = $state<string | null>(null);
  /** Entwürfe der aufgebauten Fenster (`meldeEntwurf`). */
  private entwuerfe = $state.raw<readonly Entwurf[]>([]);
  /** Das oberste Fenster fragt „Entwurf verwerfen?“. */
  private fragtVerwerfen = $state(false);
  /** Was der Spieler zuletzt vergeblich wollte (`vomSpieler`), etwa „Stall“. */
  private abgewiesen = $state<string | null>(null);
  /** Was über dem obersten Fenster liegt und vor ihm zugeht (`meldeEbene`), oberstes zuletzt. */
  private ebenen: readonly (() => void)[] = [];

  /** Aufgeschlagene Seite des obersten Steckbriefs (er meldet sie); Blättern nimmt sie mit. */
  steckbriefReiter: SteckbriefReiter = 'steckbrief';

  constructor() {
    navigation.verbindeFenster({ offen: () => this.fenster.length, zurueck: () => this.zurueck() });
  }

  get oben(): FensterAuftrag | undefined {
    return this.fenster.at(-1);
  }

  oeffne(f: FensterAuftrag): void {
    this.status = null;
    // dasselbe Fenster nicht doppelt stapeln
    const gleich = (a: FensterAuftrag) => fensterSchluessel(a) === fensterSchluessel(f);
    // Kopie: Hotspots öffnen jedes Mal mit demselben Objekt, Spruchwahl und Vorleser erkennen daran aber die einzelne Öffnung
    this.setzeStapel([...this.fenster.filter((a) => !gleich(a)), { ...f }]);
    klang.spiele(f.art === 'preisverleihung' ? 'erfolg' : 'blatt', einstellungen.ton);
  }

  /** Ersetzt das oberste Fenster (z. B. Post → Brief ohne Rückweg). */
  ersetze(f: FensterAuftrag): void {
    this.setzeStapel([...this.fenster.slice(0, -1), f]);
    klang.spiele('blatt', einstellungen.ton);
  }

  /**
   * Das gezeigte Fenster meldet an, was beim Schließen geschieht (`Fenster.svelte`, `onschliessen`). Liefert die
   * Abmeldung; sie lässt die Logik eines Fensters stehen, das inzwischen nachgerückt ist.
   */
  meldeSchliessweg(schliessen: () => void): () => void {
    if (!this.oben) throw new Error('Ein Fenster meldet seinen Schließweg an, aber keines ist offen.');
    const weg = { schluessel: fensterSchluessel(this.oben), schliessen };
    this.schliesswege = [...this.schliesswege, weg];
    return () => {
      this.schliesswege = this.schliesswege.filter((w) => w !== weg);
    };
  }

  /**
   * Der Inhalt des gezeigten Fensters füllt ab jetzt den ganzen Bildschirm (laufendes Minispiel, ADR 0058). Zettel warten so
   * lange. Liefert die Abmeldung.
   */
  meldeFuellend(): () => void {
    if (!this.oben) throw new Error('Ein Fenster will den Bildschirm füllen, aber keines ist offen.');
    const schluessel = fensterSchluessel(this.oben);
    this.fuellendes = schluessel;
    const weiter = spiel.haltMeldungenAn();
    return () => {
      if (this.fuellendes === schluessel) this.fuellendes = null;
      weiter();
    };
  }

  /** Eine Spielbühne füllt den ganzen Bildschirm: Leiste und Tutorial-Karte ruhen. Ein Fenster darüber holt sie zurück. */
  get buehneFuellt(): boolean {
    return this.fuellendes !== null && this.oben !== undefined && fensterSchluessel(this.oben) === this.fuellendes;
  }

  /**
   * Das gezeigte Fenster (oder ein Teil davon, etwa der Plan-Editor) meldet einen Entwurf an. Solange `geaendert` wahr
   * ist – der Inhalt weicht vom Anfang ab –, schließt ein Klick daneben nicht, × und Esc fragen „Entwurf verwerfen?“, und
   * Tasten wie Leiste führen nicht daran vorbei (`vomSpieler`). Liefert die Abmeldung.
   */
  meldeEntwurf(geaendert: () => boolean, folge: () => string = () => 'Deine Eingaben gehen verloren.'): () => void {
    if (!this.oben) throw new Error('Ein Fenster meldet einen Entwurf an, aber keines ist offen.');
    const entwurf: Entwurf = { schluessel: fensterSchluessel(this.oben), geaendert, folge };
    this.entwuerfe = [...this.entwuerfe, entwurf];
    return () => {
      this.entwuerfe = this.entwuerfe.filter((e) => e !== entwurf);
    };
  }

  private entwurfVon(f: FensterAuftrag): Entwurf | undefined {
    return this.entwuerfe.find((e) => e.schluessel === fensterSchluessel(f) && e.geaendert());
  }

  /**
   * Fenster, die aufgebaut sind: das oberste und darunter jene, die der Spieler schon gesehen hat (sie haben ihren
   * Schließweg angemeldet). So steht nach einem Abstecher ins Handbuch oder zum Steckbrief alles da wie vorher. Ein
   * Fenster, das noch nicht an der Reihe war, wartet; Ausnahmen: `bleibtVerdecktStehen`.
   */
  get aufgebaut(): readonly FensterAuftrag[] {
    return this.fenster.filter((f) => f === this.oben || (bleibtVerdecktStehen(f) && this.schliesswege.some((w) => w.schluessel === fensterSchluessel(f))));
  }

  /**
   * Der eine Weg, auf dem der Spieler das oberste Fenster schließt: Schließkreuz, Esc, Klick daneben und Zurück im
   * Browser. Hat es einen ungespeicherten Entwurf, fragt es erst nach; steht die Frage schon da, heißt derselbe Weg
   * „weiter bearbeiten“.
   */
  schliesseOberstes(): void {
    if (!this.oben) return;
    if (this.fragtVerwerfen) this.behalteEntwurf();
    else if (this.entwurfVon(this.oben)) this.fragtVerwerfen = true;
    else this.geheSchliessweg(this.oben);
  }

  /**
   * Eine Großansicht oder ein Erklärzettel über dem Fenster meldet sich an: Zurück im Browser schließt sie zuerst. (Esc
   * fangen sie selbst ab.) Liefert die Abmeldung.
   */
  meldeEbene(schliessen: () => void): () => void {
    this.ebenen = [...this.ebenen, schliessen];
    return () => {
      this.ebenen = this.ebenen.filter((e) => e !== schliessen);
    };
  }

  /** Zurück im Browser bei offenem Fenster (navigation.svelte.ts): was Esc täte; im laufenden Minispiel nichts. */
  private zurueck(): void {
    if (!this.oben || !wegklickbar(this.oben) || spiel.verdraengt) return;
    const ebene = this.ebenen.at(-1);
    if (ebene) ebene();
    else this.schliesseOberstes();
  }

  /** Klick neben das Fenster: schließt nur, wenn das Fenster es erlaubt und nichts verloren geht. */
  klickDaneben(): void {
    if (this.oben && danebenSchliesst(this.oben) && !this.entwurfVon(this.oben)) this.schliesseOberstes();
  }

  /** Die Rückfrage „Entwurf verwerfen?“ des obersten Fensters: ihr Satz zur Folge, sonst `null`. */
  get verwerfenFrage(): string | null {
    return this.fragtVerwerfen && this.oben ? this.entwurfVon(this.oben)?.folge() ?? null : null;
  }

  /** Antwort „Weiter bearbeiten“. */
  behalteEntwurf(): void {
    this.fragtVerwerfen = false;
  }

  /** Antwort „Verwerfen“: Das Fenster geht auf seinem gewöhnlichen Weg zu. */
  verwerfeEntwurf(): void {
    this.fragtVerwerfen = false;
    if (this.oben) this.geheSchliessweg(this.oben);
  }

  /** Es gilt die Logik, die das Fenster angemeldet hat. Hat es keine (es wird noch aufgebaut), geht es einfach zu. */
  private geheSchliessweg(f: FensterAuftrag): void {
    const weg = this.schliesswege.findLast((w) => w.schluessel === fensterSchluessel(f));
    if (weg) weg.schliessen();
    else this.schliesse();
  }

  /** Nimmt das oberste Fenster vom Stapel, ohne dessen Schließen-Logik (die ruft selbst hierher). */
  schliesse(): void {
    if (this.fenster.length > 0) klang.spiele('zu', einstellungen.ton);
    this.setzeStapel(this.fenster.slice(0, -1));
  }

  schliesseAlle(): void {
    this.setzeStapel([]);
  }

  /** Jedes Fenster liegt höchstens einmal im Stapel; kommt es noch einmal (etwa „Zum Anschlagbrett“), zählt das obere. */
  private setzeStapel(stapel: FensterAuftrag[]): void {
    const schluessel = stapel.map(fensterSchluessel);
    const fenster = stapel.filter((_, i) => schluessel.lastIndexOf(schluessel[i]!) === i);
    this.fenster = fenster;
    this.festtagsfenster = this.festtagsfenster.filter((k) => fenster.some((f) => fensterSchluessel(f) === k));
    this.fragtVerwerfen = false;
    this.abgewiesen = null;
    navigation.fensterGeaendert();
  }

  /** Warum Tasten und Leiste den Spieler gerade nicht weiterführen (oberstes Fenster zuerst), sonst `null`. */
  get sperre(): string | null {
    for (const f of this.fenster.toReversed()) {
      const grund = haeltAuf(f) ?? (this.entwurfVon(f) ? 'Entwurf noch offen.' : null)
        ?? (this.festtagsfenster.includes(fensterSchluessel(f)) ? 'Festtag noch nicht zu Ende.' : null);
      if (grund) return grund;
    }
    return null;
  }

  /**
   * Liegt unter dem obersten Fenster noch etwas vom gerade beendeten Festtag? Dann bieten seine Szenen keinen Knopf an, der in
   * einen anderen Raum führt und den Rest ungesehen schlösse.
   */
  get festtagWartet(): boolean {
    return this.fenster.slice(0, -1).some((f) => this.festtagsfenster.includes(fensterSchluessel(f)));
  }

  /**
   * Der Weg des Spielers an den offenen Fenstern vorbei: Tasten, Leiste, Tutorial-Karte. Er überspringt keine Folge und
   * verwirft keinen Entwurf; hält ein Fenster auf (`sperre`), geschieht nichts, und die Statuszeile sagt warum. Was Fenster
   * und Abläufe selbst auslösen (`betrete`, `oeffne`, `gehe`, `weiter`), geht nicht hier entlang und gilt immer.
   */
  vomSpieler(name: string, tun: () => void): void {
    if (this.sperre === null) tun();
    else this.abgewiesen = name;
  }

  /** Satz der Statuszeile, wenn der Spieler gerade aufgehalten wurde; er verschwindet mit dem Grund. */
  get abweisung(): string | null {
    const grund = this.sperre;
    return this.abgewiesen !== null && grund !== null ? `„${this.abgewiesen}“ geht gerade nicht: ${grund}` : null;
  }

  /** Aktion eines Hotspots ausführen: Raum betreten, Fenster öffnen, in der Box blättern oder eine Geste zeigen. */
  fuehreAus(a: Aktion): void {
    switch (a.art) {
      case 'raum': return this.betrete(a.raum, a.parameter);
      case 'fenster': return this.oeffne(a.fenster);
      case 'blaettern': return this.blaettereZu(a.drachenId);
      case 'geste': {
        const d = spiel.stand.drachen[a.drachenId];
        if (d) spiel.melde(gestenText(a.geste, d), 'erfolg');
        return;
      }
      default: return a satisfies never;
    }
  }

  /** Der Drache, von dem aus man blättert: der des obersten Steckbriefs, ohne offenes Fenster der in der Box. */
  private get aufgeschlagen(): string | null {
    if (this.oben) return this.oben.art === 'steckbrief' ? this.oben.drachenId : null;
    return this.dracheInDerBox;
  }

  private get dracheInDerBox(): string | null {
    return raumDerRoute(navigation.route) === 'box' ? navigation.route.parameter ?? null : null;
  }

  /** Pfeiltaste in Box und Steckbrief; `false`, wenn es hier nichts zu blättern gibt. */
  blaettere(richtung: Blaetterrichtung): boolean {
    const von = this.aufgeschlagen;
    // ein Erklärzettel über dem Steckbrief geht zuerst zu
    if (von === null || this.ebenen.length > 0) return false;
    const ziel = blaetterziele(spiel.stand, von).find((z) => z.richtung === richtung);
    if (ziel) this.blaettereZu(ziel.drachenId);
    return ziel !== undefined;
  }

  /**
   * Zeigt in Box bzw. Steckbrief einen anderen Drachen. Der Steckbrief behält die aufgeschlagene Seite und schließt eine
   * offene Rückfrage (er baut sich neu auf). Steht dahinter die Box desselben Drachen, blättert sie mit; jeder andere Raum
   * bleibt. Der Verlauf des Browsers wächst dabei nicht (`navigation.blaettere`).
   */
  blaettereZu(drachenId: string): void {
    const von = this.aufgeschlagen;
    if (von === null) throw new Error('Blättern geht nur in der Box und im Steckbrief.');
    this.status = null;
    if (this.dracheInDerBox === von) navigation.blaettere('box', drachenId);
    if (this.oben) {
      const darunter = this.fenster.slice(0, -1).filter((f) => f.art !== 'steckbrief' || f.drachenId !== drachenId);
      this.setzeStapel([...darunter, { art: 'steckbrief', drachenId, reiter: this.steckbriefReiter }]);
    }
    klang.spiele('blatt', einstellungen.ton);
  }

  betrete(raum: RaumId, parameter?: string): void {
    this.schliesseAlle();
    this.wartendeVorstellungen = [];
    this.status = null;
    klang.spiele('raum', einstellungen.ton);
    navigation.betrete(raum, parameter);
  }

  /** Raum betreten und bzw. oder Fenster öffnen (Ziel eines Halts, eines Briefs …). */
  gehe(ziel: { raum?: RaumId; parameter?: string; fenster?: FensterAuftrag }): void {
    if (ziel.raum) this.betrete(ziel.raum, ziel.parameter);
    if (ziel.fenster) this.oeffne(ziel.fenster);
  }

  /** Zum Ort eines Halts (Anschlagbrett, Box, Ei, Plan der Jahreszeit …). */
  zumHalt(h: Halt): void {
    this.gehe(haltZiel(spiel.stand, h));
  }

  /** Brief öffnen: Bindungsmomente als eigene Szene, alles andere als Brief. */
  oeffneBrief(b: Pick<Brief, 'id' | 'art'>): void {
    this.oeffne(b.art === 'bindungsmoment' ? { art: 'bindungsmoment', briefId: b.id } : { art: 'brief', briefId: b.id });
  }

  /**
   * Verpaaren (Paarungsbuch, Deckkatalog): bei einem Gelege gleich das Ei-Fenster mit dem Vergleich der neuen Eier
   * darüber – dort fällt die Entscheidung, welches Ei zu Hause brütet.
   */
  verpaare(mutter: string, vater: string): boolean {
    const r = spiel.tueMit((st) => verpaareDrachen(st, mutter, vater), (x) => x.ergebnis.text);
    if (r?.neuerRivale) this.oeffne({ art: 'rivalenVorstellung', rivaleId: r.neuerRivale.rivale });
    const ei = r?.ergebnis.eier[0];
    if (ei && spiel.stand.eier[ei.id]) this.oeffne({ art: 'ei', eiId: ei.id });
    return r !== null;
  }

  /** Warum „Weiter“ gerade nicht geht (z. B. ein Ausflug wartet auf die Wahl), sonst `null`. */
  get weiterGrund(): string | null {
    return pruefeWeiter(spiel.stand);
  }

  /**
   * „Weiter“ (bzw. „Nur eine Woche“, `einzel`): Geht es nicht, führt der Knopf zum Grund (dem laufenden Ausflug).
   * Stehen wichtige Entscheidungen offen (Plan der Jahreszeit, Festtag), fragt erst ein Fenster nach (`ohneFrage`
   * überspringt das). Danach kurz die Sanduhr, dann das Halt-Fenster mit dem Bericht über den Zeitraum und den
   * Anlässen; beginnt eine Jahreszeit, liegt darüber der Plan der Jahreszeit, ein Bindungsmoment ganz oben.
   * (Nach dem Schließen eines Fensters dürfen dessen Eigenschaften nicht mehr gelesen werden – Werte vorher merken.)
   */
  weiter(einzel = false, ohneFrage = false): void {
    if (this.beschaeftigt) return;
    if (this.weiterGrund) {
      const ausflug = laufenderAusflug(spiel.stand);
      if (ausflug) this.oeffne({ art: 'ausflug', drachenId: ausflug.drachenId });
      spiel.melde(this.weiterGrund, 'info');
      return;
    }
    if (!ohneFrage && rueckfragen(spiel.stand).length > 0) {
      this.oeffne({ art: 'weiterFragen', einzel });
      return;
    }
    const lauf = (): void => {
      const r = spiel.weiter(einzel);
      this.beschaeftigt = false;
      this.status = null;
      if (!r) return;
      this.schliesseAlle();
      this.oeffne({ art: 'halt' });
      if (r.halte.some((h) => h.art === 'jahreszeit')) this.oeffne({ art: 'jahreszeit' });
      const moment = r.halte.find((h) => h.art === 'bindungsmoment' && h.briefId);
      if (moment?.briefId) this.oeffne({ art: 'bindungsmoment', briefId: moment.briefId });
    };
    this.beschaeftigt = true;
    this.status = einzel ? 'Eine Woche vergeht …' : 'Die Zeit vergeht …';
    klang.spiele('weiter', einstellungen.ton);
    if (bewegungReduziert()) lauf();
    else setTimeout(lauf, 450);
  }

  /**
   * Starts eines Festtags austragen: zuerst der selbst geführte (Rennzeit, Punkte bzw. in der Schau p aus dem
   * Minispiel, falls übergeben). Wartet danach noch ein selbst geführter Start – der Ligakampf, den man zusätzlich selbst
   * kämpfen darf (ADR 0033) – oder ein Start des Personals zum Zuschauen, geht es dort weiter (`festtagWeiter`); sonst alle übrigen offenen Starts mit dem Personal. Danach das
   * Ergebnisfenster für alle Starts und darüber die Bindungsmomente, die dabei entstanden sind.
   */
  trageAus(festtagId: string, selbst?: { startId: string; ausfuehrung: Ausfuehrung }): void {
    const momente: string[] = [];
    if (selbst) {
      const r = spiel.tueMit((st) => werteStartAus(st, selbst.startId, selbst.ausfuehrung));
      if (r) {
        momente.push(...r.bindungsmomente.map((b) => b.id));
        this.merkeVorstellungen(r.neueRivalen);
      }
      this.festtagWeiter(festtagId, momente);
      return;
    }
    this.schliesseFesttagAb(festtagId, momente);
  }

  /**
   * Nach einem Start am Festtag: der nächste selbst geführte, dann einer, bei dem man dem Personal zuschauen kann (dort
   * führt „Zum Ergebnis“ daran vorbei; ohne `mitZuschauen` gleich weiter), sonst die Ergebnisse. `momente`: Bindungsmomente (Briefe) aus dem letzten Start.
   */
  festtagWeiter(festtagId: string, momente: readonly string[], mitZuschauen = true): void {
    const selbst = offenerSelbstStart(spiel.stand, festtagId);
    const zuschauen = mitZuschauen ? zuschauStarts(spiel.stand, festtagId)[0] : undefined;
    if (selbst) this.ersetzeOderOeffne({ art: 'minispiel', startId: selbst });
    else if (zuschauen) this.ersetzeOderOeffne({ art: 'zuschauen', startId: zuschauen });
    else {
      this.schliesseFesttagAb(festtagId, momente);
      return;
    }
    for (const id of momente) this.oeffne({ art: 'bindungsmoment', briefId: id });
  }

  /** Wertet einen Start (im Turnier: seine laufende Runde), den das Personal führt und dem der Spieler zuschaut. */
  wertePersonalstart(startId: string): Personalausgang | null {
    const turnier = spiel.stand.wettbewerb.offeneStarts.find((x) => x.id === startId)?.turnier !== undefined;
    const r = spiel.tueMit((st) => (turnier ? werteTurnierRundeAus(st, startId, 'coach') : { weiter: false as const, ...werteStartAus(st, startId, 'coach') }));
    if (!r) return null;
    if (r.weiter) return { weiter: true, momente: [] };
    this.merkeVorstellungen(r.neueRivalen);
    return { weiter: false, momente: r.bindungsmomente.map((b) => b.id) };
  }

  /** Wertet eine einzelne Turnierrunde aus; liefert `true`, wenn der Drache weiterkommt und das nächste Match ansteht. */
  werteTurnierRunde(festtagId: string, startId: string, ausfuehrung: Ausfuehrung): boolean {
    const r = spiel.tueMit((st) => werteTurnierRundeAus(st, startId, ausfuehrung));
    if (!r) return false;
    if (r.weiter) return true;
    const momente = r.bindungsmomente.map((b) => b.id);
    this.merkeVorstellungen(r.neueRivalen);
    this.festtagWeiter(festtagId, momente);
    return false;
  }

  private schliesseFesttagAb(festtagId: string, momente: readonly string[]): void {
    for (const start of spiel.stand.wettbewerb.offeneStarts.filter((x) => x.festtag === festtagId && x.fuehrung === 'personal')) {
      const r = spiel.tueMit((st) => werteStartAus(st, start.id, 'coach'));
      if (r) this.merkeVorstellungen(r.neueRivalen);
    }
    const vorstellungen = this.wartendeVorstellungen;
    this.wartendeVorstellungen = [];
    // Nach Siegen folgt auf das Ergebnis die Preisverleihung (Spieltest 2, Nr. 24), darunter eine neue Vorstellung;
    // ganz oben liegen die Bindungsmomente.
    const stapel: FensterAuftrag[] = [
      ...vorstellungen.map((rivaleId): FensterAuftrag => ({ art: 'rivalenVorstellung', rivaleId })),
      ...(preiseAmFesttag(spiel.stand, festtagId).length > 0
        ? [{ art: 'preisverleihung', anlass: { art: 'festtag', festtagId } } as const] : []),
      { art: 'ergebnis', festtagId },
      ...momente.map((briefId): FensterAuftrag => ({ art: 'bindungsmoment', briefId })),
    ];
    this.oeffneStapel(stapel);
    this.festtagsfenster = stapel.map(fensterSchluessel);
  }

  private merkeVorstellungen(neue: readonly RivalenErstbegegnung[]): void {
    for (const e of neue) {
      if (!this.wartendeVorstellungen.includes(e.rivale)) this.wartendeVorstellungen.push(e.rivale);
    }
  }

  private oeffneStapel(liste: readonly FensterAuftrag[]): void {
    const [erstes, ...rest] = liste;
    if (!erstes) return;
    this.ersetzeOderOeffne(erstes);
    for (const f of rest) this.oeffne(f);
  }

  /** Ersetzt das oberste Fenster, wenn es sich nicht wegklicken lässt (laufendes Minispiel), sonst öffnet es ein neues. */
  private ersetzeOderOeffne(f: FensterAuftrag): void {
    if (this.oben && !wegklickbar(this.oben)) this.ersetze(f);
    else this.oeffne(f);
  }

  get ungelesen(): number {
    return ungelesenePost(spiel.stand);
  }
}

export const oberflaeche = new Oberflaeche();
