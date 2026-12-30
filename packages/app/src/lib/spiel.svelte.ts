/**
 * Zentraler Spielzustand der App (Svelte 5).
 *
 * Der Kern liefert reine Aktionen `aktion(stand, …) → neuer stand`. Der Store hält den aktuellen
 * Stand (`$state.raw`: unveränderlich, wird nur ersetzt), führt Aktionen aus, fängt `Spielfehler`
 * ab und zeigt sie als Meldung, speichert automatisch im Browser und merkt sich den Bericht über den letzten
 * Zeitraum („Weiter“ bzw. „Nur eine Woche“; Finanzen für die Truhe im Kontor).
 *
 * Der Store schreibt nur das Gestüt, das diese Seite offen hat (`platz`); ein Wechsel lädt die Seite neu (ADR 0050).
 *
 * Vorführstände (`?demo=start|ausgebaut|zucht|…`, siehe demo.ts) werden nicht gespeichert – für Aufnahmen und Tests.
 */
import {
  type NeuesSpielOptionen, type Spielstand, type WeiterErgebnis, type Zeitraumbericht, kalender, naechsteWoche, neuesSpiel as kernNeuesSpiel,
  serialisiere, weiter as kernWeiter,
} from '@drachen/kern';
import { aufschriftVon } from './aufschrift.ts';
import {
  BESCHAEDIGT_SCHLUESSEL, type Speicher, dateiname, fehlerMelden, fehlerText, spielstandAusDatei, zufallsSeed,
} from './speicher.ts';
import { type Start, browserSpeicher, ladeStart, sucheVermisstes } from './offener-platz.ts';
import { type Umgebung, schalteUm, vermerkeAufschrift } from './plaetze.ts';
import { browserAblage } from './platz-ablage.ts';
import { ERSTER_PLATZ, type PlatzId, platzSchluessel } from './platz-schluessel.ts';
import { neuLadenImHof } from './routen.ts';
import type { DemoName } from './demo.ts';
import { ENTWICKLERHILFEN, entwicklerteile } from './entwicklerhilfen.ts';
import { bitteUmDauerspeicher } from './dauerspeicher.ts';
import { type SicherungsAnlass, alsSicherung, sichere, sichereMitFrist } from './sicherungen.ts';
import { StandSchreiber } from './stand-schreiber.ts';
import { TAB_SCHLUESSEL, Tabwache } from './tabwache.ts';

export interface Meldung {
  id: number;
  art: 'fehler' | 'erfolg' | 'info';
  text: string;
}

/** Suchparameter aus `location.search` (Vorrang) und dem Abfrageteil des Hash. */
function adressParameter(): URLSearchParams {
  const params = new URLSearchParams(globalThis.location?.search ?? '');
  const hashSuche = (globalThis.location?.hash ?? '').split('?')[1];
  if (hashSuche) {
    for (const [k, v] of new URLSearchParams(hashSuche)) if (!params.has(k)) params.set(k, v);
  }
  return params;
}

/** Rohwert von `demo` aus der Adresse (vor oder hinter dem Hash); Prüfung gegen `DEMO_NAMEN` erst im nachgeladenen `demo.ts`. Die veröffentlichte Fassung kennt ihn nicht. */
function demoParamAusAdresse(): string | null {
  return ENTWICKLERHILFEN ? adressParameter().get('demo') || null : null;
}

/** `?seed=<n>`: fester Seed für ein neues Spiel ohne gespeicherten Stand (Durchspieltest: Ablauf hängt am Seed, nicht am Zufall). */
function seedAusAdresse(): number | null {
  const roh = new URLSearchParams(globalThis.location?.search ?? '').get('seed');
  const seed = roh === null ? Number.NaN : Number(roh);
  return Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32 ? seed : null;
}

/** Eine Meldung, die das Neuladen beim Start überdauert (nur dieser Tab). */
const HINWEIS_SCHLUESSEL = 'drachengestuet.hinweis-nach-neuladen';

function merkeHinweis(text: string): void {
  try {
    sessionStorage.setItem(HINWEIS_SCHLUESSEL, text);
  } catch (e) {
    console.warn(text, e);
  }
}

function nimmHinweis(): string | null {
  try {
    const text = sessionStorage.getItem(HINWEIS_SCHLUESSEL);
    if (text !== null) sessionStorage.removeItem(HINWEIS_SCHLUESSEL);
    return text;
  } catch {
    return null;
  }
}

/** Lässt sich dieser Stand laden? Sonst die Meldung. */
export function standFehler(text: string): string | null {
  try {
    spielstandAusDatei(text);
    return null;
  } catch (e) {
    return fehlerText(e);
  }
}

class Spiel {
  /** Aktueller Spielstand (wird bei jeder Aktion ersetzt). */
  stand = $state.raw<Spielstand>(null as unknown as Spielstand);
  /** Bericht über den Zeitraum bis zum letzten Halt bzw. Einzelschritt (Finanzen, Ereignisse). */
  bericht = $state.raw<Zeitraumbericht | null>(null);
  meldungen = $state<Meldung[]>([]);
  /** Meldungen werden gerade nicht gezeigt (`haltMeldungenAn`). */
  meldungenWarten = $state(false);
  /** Einstieg (Willkommen, Lehrgen) zeigen? */
  einstieg = $state(false);
  /** Zeitpunkt der letzten automatischen Sicherung. */
  gesichert = $state<Date | null>(null);
  /**
   * Erster Start ohne gespeicherten Stand und ohne `?seed=`: Die App bietet „Gestüt gründen“ an. Bis zum Siegel läuft
   * ein klassisches Spiel; wer das Gründen schließt, spielt es (wie vor der Gründungsurkunde).
   */
  gruendungAnbieten = $state(false);
  /** Der klassische Stand, der unter der angebotenen Gründung liegt; unberührt wird er nicht gespeichert. */
  private vorlaeufig: Spielstand | null = null;
  /** `?seed=<n>` aus der Adresse: Weltsamen beim Gründen (Tests, Vorführadressen), sonst `null`. */
  readonly adressSeed: number | null = seedAusAdresse();

  /** Ein anderer Tab hat das Speichern übernommen: Dieser speichert nicht mehr und ist gesperrt (`TabHinweis`). */
  verdraengt = $state(false);

  /** Ein Wechsel des Gestüts läuft: Bis zum Neuladen ändert sich nichts mehr. */
  wechselt = $state(false);

  private _demo = $state<DemoName | null>(null);
  private readonly demoParam: string | null = demoParamAusAdresse();
  private naechsteMeldung = 1;
  private speicherTimer: ReturnType<typeof setTimeout> | null = null;
  private speicher: Speicher | null = null;
  /** Der Browser ist auf dieser Seite schon gebeten, die Daten zu behalten (`dauerspeicher.ts`). */
  private dauerhaftErbeten = false;
  private tabwache: Tabwache | null = null;
  private schreiber: StandSchreiber | null = null;
  /** Das Gestüt, das diese Seite offen hat (im Vorführstand ohne Bedeutung). */
  private platz: PlatzId = ERSTER_PLATZ;

  /** Vorführstand: wird nicht gespeichert. */
  get demo(): DemoName | null {
    return this._demo;
  }

  /** Wird gespeichert? Nein im Vorführstand und ohne Browserspeicher; dann gibt es auch nur dieses eine Gestüt. */
  get speichert(): boolean {
    return this.speicher !== null;
  }

  /**
   * Lädt das offene Gestüt; erst danach gibt es einen `stand`. Mit `?demo=` wird `demo.ts` dynamisch nachgeladen (App-Regel
   * 9) und der Vorführstand samt Adressschaltern (`mitAdresse`) aufgebaut. Wirft, wenn der Browser den Stand nicht hergibt.
   */
  async vorbereiten(): Promise<void> {
    if (entwicklerteile && this.demoParam) {
      const { DEMOS, istDemo, mitAdresse } = await entwicklerteile.demo();
      if (istDemo(this.demoParam)) {
        const d = DEMOS[this.demoParam]();
        this._demo = this.demoParam;
        this.speicher = null;
        this.stand = mitAdresse(d.stand, adressParameter());
        this.bericht = d.bericht;
        return;
      }
    }
    const start = await this.ladeNormal();
    await this.sichereVorUmstellung(start);
    await this.findeRuhende(start);
  }

  /** Hat das Laden den Stand migriert, liegt der alte Text in den Sicherungen, bevor der neue ihn überschreibt. */
  private async sichereVorUmstellung({ geladen }: Start): Promise<void> {
    if (!this.speicher || geladen.art !== 'geladen' || geladen.vorUmstellung === null) return;
    if (await sichereMitFrist(alsSicherung(geladen.stand, 'umstellung', Date.now(), this.platz, geladen.vorUmstellung))) return;
    this.melde('Dein Spielstand ist jetzt auf dem Stand der neuen Spielversion. Der alte ließ sich nicht sichern. Speichere das Gestüt als Datei.', 'fehler');
  }

  /** Der Browserspeicher ist leer, aber vielleicht ruht ein Gestüt in der Ablage: dieses öffnen statt neu zu beginnen. */
  private async findeRuhende(start: Start): Promise<void> {
    if (!this.speicher) return;
    const mitgebracht = nimmHinweis();
    if (mitgebracht) this.melde(mitgebracht, 'fehler');
    const { neuLaden, hinweis } = await sucheVermisstes(this.umgebung(), start, standFehler);
    if (neuLaden === null) {
      if (hinweis) this.melde(hinweis, 'fehler');
      return;
    }
    if (hinweis) merkeHinweis(hinweis);
    this.wechselt = true;
    // Ein neues Spiel beginnt nach dem Laden genau so, wie die Adresse es verlangt (`?seed=`, `?gruenden=`)
    if (neuLaden === 'gestuet') neuLadenImHof();
    else location.reload();
    // Die Seite lädt neu; bis dahin nichts mehr aufbauen und nichts speichern
    await new Promise(() => undefined);
  }

  private umgebung(): Umgebung {
    if (!this.speicher) throw new Error('Ohne Browserspeicher gibt es keine Plätze');
    return { speicher: this.speicher, ablage: browserAblage, darfSchreiben: () => this.pruefeTab() };
  }

  private async ladeNormal(): Promise<Start> {
    this.speicher = browserSpeicher();
    if (this.speicher) {
      // Vor dem Laden übernehmen, damit ein anderer Tab den Stand nicht mehr ändert
      this.tabwache = new Tabwache(this.speicher, `${Date.now()}-${zufallsSeed()}`);
      this.tabwache.uebernimm();
    }
    const start = await ladeStart();
    const { platz, geladen, unlesbar } = start;
    this.platz = platz;
    if (this.speicher) this.schreiber = new StandSchreiber(this.umgebung(), platz);
    if (geladen.art === 'geladen') {
      this.stand = geladen.stand;
      this.einstieg = this.leseEinstieg() === false;
      this.bericht = this.leseBericht();
    } else {
      this.stand = kernNeuesSpiel(this.adressSeed ?? zufallsSeed());
      this.einstieg = true;
      this.gruendungAnbieten = this.adressSeed === null;
      this.vorlaeufig = this.stand;
      if (unlesbar !== null && this.speicher) {
        // Der Stand bleibt an seinem Platz; hier beginnt ein anderes Gestüt (ADR 0050)
        const fehler = schalteUm(this.speicher, platz);
        if (fehler) this.melde(fehler, 'fehler');
        this.melde(`Der gespeicherte Spielstand ließ sich nicht laden (${unlesbar.replace(/\.$/, '')}). Im Menü unter „Deine Gestüte“ findest du ihn als Datei.`, 'fehler');
      }
    }
    return start;
  }

  // ---------------------------------------------------------------- Aktionen

  /**
   * Führt eine Aktion aus, die einen neuen Stand liefert. Bei `Spielfehler` bleibt der Stand
   * unverändert und es erscheint eine Meldung. Liefert, ob die Aktion gelang.
   */
  tue(aktion: (stand: Spielstand) => Spielstand, erfolg?: string): boolean {
    if (this.wechselt) return false;
    try {
      this.stand = aktion(this.stand);
      if (erfolg) this.melde(erfolg, 'erfolg');
      return true;
    } catch (e) {
      this.melde(fehlerMelden(e), 'fehler');
      return false;
    }
  }

  /** Wie `tue`, für Aktionen mit Zusatzergebnis `{ stand, … }`; liefert das Zusatzergebnis oder `null`. */
  tueMit<T extends { stand: Spielstand }>(aktion: (stand: Spielstand) => T, erfolg?: (ergebnis: T) => string): T | null {
    if (this.wechselt) return null;
    try {
      const ergebnis = aktion(this.stand);
      this.stand = ergebnis.stand;
      if (erfolg) this.melde(erfolg(ergebnis), 'erfolg');
      return ergebnis;
    } catch (e) {
      this.melde(fehlerMelden(e), 'fehler');
      return null;
    }
  }

  /**
   * „Weiter“ bis zum nächsten Halt bzw. „Nur eine Woche“ (`einzel`). Der Bericht bleibt für Halt-Fenster und Truhe
   * erhalten. Liefert das Ergebnis oder `null` (z. B. ein Ausflug wartet noch auf die Wahl).
   */
  weiter(einzel = false): WeiterErgebnis | null {
    const vorher = kalender(this.stand.woche).jahr;
    const r = this.tueMit((s) => (einzel ? naechsteWoche(s) : kernWeiter(s)));
    if (!r) return null;
    if (kalender(r.stand.woche).jahr > vorher) this.sichereAutomatisch('jahr');
    this.bericht = r.bericht;
    try {
      this.speicher?.setItem(platzSchluessel('bericht', this.platz), JSON.stringify(r.bericht));
    } catch {
      // ignorieren
    }
    return r;
  }

  /** Gibt es ein eigenes Gestüt, das eine Gründung nicht ersetzen darf? Nein beim ersten Start und im Vorführstand. */
  get gruendetDaneben(): boolean {
    return this.speichert && !this.gruendungAnbieten;
  }

  /**
   * Gründet das Gestüt dieser Seite (ADR 0031): Urkunde, Voreinstellung, Startweg mit Gründern. Bei einem Spielfehler
   * bleibt alles unberührt und die Meldung erscheint. Liefert, ob es gelang. Ein weiteres Gestüt legt `gestuete.ts` an.
   */
  gruende(seed: number, optionen: NeuesSpielOptionen): boolean {
    try {
      this.stand = kernNeuesSpiel(seed, optionen);
    } catch (e) {
      this.melde(fehlerMelden(e), 'fehler');
      return false;
    }
    this.bericht = null;
    this.einstieg = true;
    this.gruendungAnbieten = false;
    this.schreibeEinstieg(false);
    this.melde(`Das Gestüt ${this.stand.gestuet.name} ist gegründet.`, 'erfolg');
    return true;
  }

  /**
   * Ersetzt den laufenden Stand durch einen geprüften (Import oder vorbereiteter Stand) und schließt den Erststart ab.
   * Erst liegt der alte in den Sicherungen, dann der neue im Browser. Gelingt eins davon nicht, bleibt alles, wie es war,
   * und die Meldung erscheint. Ohne Sicherung geht es nur weiter, wenn der Spieler den alten Stand als Datei hat
   * (`alsDateiGesichert`). Liefert, ob der neue Stand gilt.
   */
  async uebernehmeStand(stand: Spielstand, alsDateiGesichert: boolean): Promise<boolean> {
    if (this.wechselt) return false;
    const ungespeichert = this.speicherTimer !== null;
    // Solange gesichert und gespeichert wird, ändert sich der alte Stand nicht mehr
    this.wechselt = true;
    try {
      if (this.zuSichern && !(await sichereMitFrist(alsSicherung(this.stand, 'ersetzt', Date.now(), this.platz))) && !alsDateiGesichert) {
        this.melde('Nicht geladen: Dein laufender Stand ließ sich nicht sichern. Speichere ihn zuerst als Datei.', 'fehler');
        return false;
      }
      if (this.schreiber && !(await this.speichere(stand))) return false;
      this.stand = stand;
    } finally {
      this.wechselt = false;
      // Der Takt des automatischen Speicherns kann während der Sperre verstrichen sein
      if (ungespeichert && this.stand !== stand) void this.speichereJetzt();
    }
    this.bericht = null;
    this.gruendungAnbieten = false;
    this.einstiegSchliessen();
    return true;
  }

  /** Lädt einen Spielstand aus Dateitext (`titel`: Name eines vorbereiteten Stands); bei Fehlern bleibt alles, wie es war. */
  async ladeAusText(text: string, titel: string, alsDateiGesichert: boolean): Promise<boolean> {
    try {
      const gelungen = await this.uebernehmeStand(spielstandAusDatei(text), alsDateiGesichert);
      if (gelungen) this.melde(`Spielstand „${titel}“ geladen.`, 'erfolg');
      return gelungen;
    } catch (e) {
      this.melde(`Laden fehlgeschlagen: ${fehlerText(e)}`, 'fehler');
      return false;
    }
  }

  /** Spielstand als Datei (Name und Inhalt). */
  export(): { name: string; text: string } {
    return { name: dateiname(this.stand), text: serialisiere(this.stand) };
  }

  einstiegSchliessen(): void {
    this.einstieg = false;
    this.schreibeEinstieg(true);
  }

  einstiegZeigen(): void {
    this.einstieg = true;
  }

  // ---------------------------------------------------------------- Meldungen

  melde(text: string, art: Meldung['art'] = 'info'): void {
    const meldung: Meldung = { id: this.naechsteMeldung++, art, text };
    this.meldungen = [...this.meldungen.slice(-3), meldung];
    if (art !== 'fehler') this.laesstAblaufen(meldung.id);
  }

  private laesstAblaufen(id: number): void {
    setTimeout(() => { if (!this.meldungenWarten) this.entferneMeldung(id); }, 6000);
  }

  /**
   * Meldungen warten, solange eine Spielbühne den Bildschirm füllt: Sie erscheinen erst danach und bleiben dann ihre volle
   * Zeit stehen. Liefert, was sie wieder freigibt.
   */
  haltMeldungenAn(): () => void {
    this.meldungenWarten = true;
    return () => {
      this.meldungenWarten = false;
      for (const m of this.meldungen) if (m.art !== 'fehler') this.laesstAblaufen(m.id);
    };
  }

  entferneMeldung(id: number): void {
    this.meldungen = this.meldungen.filter((m) => m.id !== id);
  }

  // ---------------------------------------------------------------- Speichern

  /** Lohnt der laufende Stand eine Sicherung? Nicht im Vorführstand und nicht vor dem ersten „Weiter“ des Erststarts. */
  private get zuSichern(): boolean {
    return this.speicher !== null && !(this.gruendungAnbieten && this.stand.woche === 0);
  }

  /** Automatische Sicherung des laufenden Stands, nebenbei. */
  private sichereAutomatisch(anlass: SicherungsAnlass): void {
    if (!this.zuSichern) return;
    void sichere(alsSicherung(this.stand, anlass, Date.now(), this.platz));
  }

  /** Rohtext eines Stands, der sich vor ADR 0050 beim Start nicht laden ließ; sonst `null`. */
  beschaedigterStand(): string | null {
    try {
      return this.speicher?.getItem(BESCHAEDIGT_SCHLUESSEL) ?? null;
    } catch {
      return null;
    }
  }

  private pruefeTab(): boolean {
    if (this.tabwache && !this.tabwache.gehoertUns()) this.verdraengt = true;
    return !this.verdraengt;
  }

  /** Speichert diesen Stand. Liefert, ob er im Browser steht; sonst erscheint eine Meldung (oder `TabHinweis`). */
  private async speichere(stand: Spielstand): Promise<boolean> {
    if (!this.schreiber || !this.pruefeTab()) return false;
    let fehler: string | null;
    try {
      fehler = await this.schreiber.schreibe(serialisiere(stand));
    } catch (e) {
      fehler = `Der Spielstand konnte nicht gespeichert werden. ${fehlerMelden(e)}`;
    }
    if (!this.pruefeTab()) return false;
    if (fehler) {
      this.melde(fehler, 'fehler');
      return false;
    }
    this.vermerke(stand);
    // Erst wenn es etwas zu verlieren gibt: Firefox fragt den Spieler
    if (stand.woche > 0 && !this.dauerhaftErbeten) {
      this.dauerhaftErbeten = true;
      void bitteUmDauerspeicher();
    }
    return true;
  }

  /** Der Stand ist gespeichert: Zeitpunkt und Aufschrift in der Liste der Gestüte. */
  private vermerke(stand: Spielstand): void {
    const jetzt = new Date();
    this.gesichert = jetzt;
    const ohneAufschrift = this.speicher && vermerkeAufschrift(this.speicher, this.platz, aufschriftVon(stand, jetzt.getTime()));
    if (ohneAufschrift) console.warn('Gestüt gespeichert, Liste nicht erneuert:', ohneAufschrift);
  }

  /** Speichert den laufenden Stand, ohne auf den Takt des automatischen Speicherns zu warten. */
  private async speichereJetzt(): Promise<boolean> {
    if (this.speicherTimer) clearTimeout(this.speicherTimer);
    this.speicherTimer = null;
    return !this.wechselt && (await this.speichere(this.stand));
  }

  /** Die Seite verschwindet vielleicht: Was noch nicht sicher in der Ablage steht, kommt sofort in den Browserspeicher. */
  private trageNach(): void {
    if (!this.schreiber || this.wechselt || !(this.speicherTimer || this.schreiber.schreibt) || !this.pruefeTab()) return;
    const fehler = this.schreiber.schreibeSofort(serialisiere(this.stand));
    if (fehler) console.warn('Letzte Änderungen nicht gespeichert:', fehler);
    else this.vermerke(this.stand);
  }

  /**
   * Speichert den laufenden Stand und führt dann einen Wechsel des Gestüts aus (`plaetze.ts`). Gelingt er, lädt die Seite
   * neu; sonst erscheint die Meldung und es geht weiter wie vorher. Liefert, ob die Seite neu lädt.
   */
  async wechsle(vorgang: (u: Umgebung) => Promise<string | null>): Promise<boolean> {
    if (this.wechselt || !this.speicher) return false;
    this.wechselt = true;
    let gelungen = false;
    try {
      if (await this.speichere(this.stand)) {
        const fehler = await vorgang(this.umgebung());
        gelungen = fehler === null;
        if (fehler !== null) this.melde(fehler, 'fehler');
      }
    } catch (e) {
      this.melde(fehlerMelden(e), 'fehler');
    }
    if (gelungen) neuLadenImHof();
    else this.wechselt = false;
    return gelungen;
  }

  /** Ändert an den Plätzen etwas, ohne das Gestüt zu wechseln (Umbenennen, Löschen). Liefert, ob es gelang. */
  async verwalte(vorgang: (u: Umgebung) => Promise<string | null>): Promise<boolean> {
    if (this.wechselt || !this.speicher || !this.pruefeTab()) return false;
    try {
      const fehler = await vorgang(this.umgebung());
      if (fehler === null) return true;
      this.melde(fehler, 'fehler');
    } catch (e) {
      this.melde(fehlerMelden(e), 'fehler');
    }
    return false;
  }

  /** Startet das automatische Speichern (einmal beim Start der App aufrufen). */
  autospeichernVerbinden(): () => void {
    const beimVerlassen = (): void => this.trageNach();
    // Auf dem Telefon kommt nach dem Verstecken oft kein weiteres Ereignis mehr
    const beimVerstecken = (): void => {
      if (document.visibilityState === 'hidden') this.trageNach();
    };
    const beiSpeicher = (e: StorageEvent): void => {
      if (e.key === TAB_SCHLUESSEL) this.pruefeTab();
    };
    // Aus dem Vor-/Zurück-Speicher des Browsers geholt: Inzwischen kann ein anderer Tab gespielt haben
    const beimZeigen = (): void => void this.pruefeTab();
    window.addEventListener('pagehide', beimVerlassen);
    document.addEventListener('visibilitychange', beimVerstecken);
    window.addEventListener('storage', beiSpeicher);
    window.addEventListener('pageshow', beimZeigen);
    const aufraeumen = $effect.root(() => {
      $effect(() => {
        // Vor jeder Bedingung gelesen: Nur so läuft der Effekt bei jeder Änderung des Stands
        const stand = this.stand;
        if (this.speicherTimer) clearTimeout(this.speicherTimer);
        this.speicherTimer = null;
        // Gespeichert gälte er beim Neuladen als eigenes Gestüt, und die Gründung käme nicht wieder
        if (this.gruendungAnbieten && stand === this.vorlaeufig) return;
        this.speicherTimer = setTimeout(() => void this.speichereJetzt(), 300);
      });
    });
    return () => {
      aufraeumen();
      window.removeEventListener('pagehide', beimVerlassen);
      document.removeEventListener('visibilitychange', beimVerstecken);
      window.removeEventListener('storage', beiSpeicher);
      window.removeEventListener('pageshow', beimZeigen);
    };
  }

  private leseEinstieg(): boolean {
    try {
      return this.speicher?.getItem(platzSchluessel('einstieg', this.platz)) === '1';
    } catch {
      return false;
    }
  }

  private leseBericht(): Zeitraumbericht | null {
    try {
      const roh = this.speicher?.getItem(platzSchluessel('bericht', this.platz));
      const b = roh ? (JSON.parse(roh) as Zeitraumbericht) : null;
      return b && b.bis === this.stand.woche ? b : null;
    } catch {
      return null;
    }
  }

  private schreibeEinstieg(gesehen: boolean): void {
    try {
      if (gesehen) this.speicher?.setItem(platzSchluessel('einstieg', this.platz), '1');
      else this.speicher?.removeItem(platzSchluessel('einstieg', this.platz));
    } catch {
      // ignorieren
    }
  }
}

export const spiel = new Spiel();
