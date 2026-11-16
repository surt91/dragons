/**
 * Zentraler Spielzustand der App (Svelte 5).
 *
 * Der Kern liefert reine Aktionen `aktion(stand, …) → neuer stand`. Der Store hält den aktuellen
 * Stand (`$state.raw`: unveränderlich, wird nur ersetzt), führt Aktionen aus, fängt `Spielfehler`
 * ab und zeigt sie als Meldung, speichert automatisch im Browser und merkt sich den Bericht über den letzten
 * Zeitraum („Weiter“ bzw. „Nur eine Woche“; Finanzen für die Truhe im Kontor).
 *
 * Vorführstände (`?demo=start|ausgebaut|zucht|…`, siehe demo.ts) werden nicht gespeichert – für Aufnahmen und Tests.
 */
import {
  GERAETE, type GeraetId, type NeuesSpielOptionen, type Spielstand, type WeiterErgebnis, type Zeitraumbericht, beginneAusflug, naechsteWoche, neuesSpiel as kernNeuesSpiel,
  serialisiere, weiter as kernWeiter,
} from '@drachen/kern';
import {
  type Speicher, dateiname, fehlerMelden, fehlerText, ladeSpielstand, speichereSpielstand, spielstandAusDatei, zufallsSeed,
} from './speicher.ts';
import { DEMOS, istDemo, mitSaisonende, mitVielenTrophaeen, type DemoName } from './demo.ts';

export interface Meldung {
  id: number;
  art: 'fehler' | 'erfolg' | 'info';
  text: string;
}

const EINSTIEG_SCHLUESSEL = 'drachengestuet.einstieg-gesehen.v2';
const BERICHT_SCHLUESSEL = 'drachengestuet.letzter-bericht.v3';

function browserSpeicher(): Speicher | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** `demo` aus der Adresse (vor oder hinter dem Hash). */
function demoAusAdresse(): DemoName | null {
  const roh = new URLSearchParams(location.search).get('demo') ?? new URLSearchParams(location.hash.split('?')[1] ?? '').get('demo');
  return roh && istDemo(roh) ? roh : null;
}

/** `?seed=<n>`: fester Seed für ein neues Spiel ohne gespeicherten Stand (Durchspieltest: Ablauf hängt am Seed, nicht am Zufall). */
function seedAusAdresse(): number | null {
  const roh = new URLSearchParams(location.search).get('seed');
  const seed = roh === null ? Number.NaN : Number(roh);
  return Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32 ? seed : null;
}

class Spiel {
  /** Aktueller Spielstand (wird bei jeder Aktion ersetzt). */
  stand = $state.raw<Spielstand>(null as unknown as Spielstand);
  /** Bericht über den Zeitraum bis zum letzten Halt bzw. Einzelschritt (Finanzen, Ereignisse). */
  bericht = $state.raw<Zeitraumbericht | null>(null);
  meldungen = $state<Meldung[]>([]);
  /** Einstieg (Willkommen, Lehrgen) zeigen? */
  einstieg = $state(false);
  /** Zeitpunkt der letzten automatischen Sicherung. */
  gesichert = $state<Date | null>(null);
  /** Vorführstand: wird nicht gespeichert. */
  readonly demo: DemoName | null = demoAusAdresse();
  /**
   * Erster Start ohne gespeicherten Stand und ohne `?seed=`: Die App bietet „Gestüt gründen“ an. Bis zum Siegel läuft
   * ein klassisches Spiel; wer das Gründen schließt, spielt es (wie vor der Gründungsurkunde).
   */
  gruendungAnbieten = $state(false);
  /** `?seed=<n>` aus der Adresse: Weltsamen beim Gründen (Tests, Vorführadressen), sonst `null`. */
  readonly adressSeed: number | null = seedAusAdresse();

  private naechsteMeldung = 1;
  private speicherTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly speicher = this.demo ? null : browserSpeicher();

  constructor() {
    if (this.demo) {
      const d = DEMOS[this.demo]();
      // nur für Aufnahmen: Datum verschieben (Jahreszeiten), `?woche=<n>` …
      const roh = new URLSearchParams(location.search).get('woche');
      const woche = roh === null ? Number.NaN : Number(roh);
      let stand = Number.isInteger(woche) && woche >= 0 ? { ...d.stand, woche } : d.stand;
      // und Ausbaustufen setzen, `?stufen=labor:1,stall:2`
      for (const teil of (new URLSearchParams(location.search).get('stufen') ?? '').split(',').filter(Boolean)) {
        const [g, n] = teil.split(':');
        if (g && g in stand.gebaeude && Number(n) >= 1) stand = { ...stand, gebaeude: { ...stand.gebaeude, [g]: Number(n) } };
      }
      // und den Kassenstand, `?gold=0` (z. B. angeschriebenes Nenngeld bei leerer Truhe)
      const gold = Number(new URLSearchParams(location.search).get('gold') ?? Number.NaN);
      if (Number.isFinite(gold) && gold >= 0) stand = { ...stand, gestuet: { ...stand.gestuet, geld: gold } };
      // und Drachen in den Ruhestand schicken, `?ruhestand=D1` (Sonnenwiese, Boxansicht auf der Wiese)
      for (const id of (new URLSearchParams(location.search).get('ruhestand') ?? '').split(',').filter(Boolean)) {
        const d = stand.drachen[id];
        if (d) stand = { ...stand, drachen: { ...stand.drachen, [id]: { ...d, status: 'ruhestand' } } };
      }
      // und die Geräte, `?geraete=keine` bzw. `?geraete=schierlampe,pigmentprisma` (Ei-Fenster ohne Geräte …)
      const geraete = new URLSearchParams(location.search).get('geraete');
      if (geraete !== null) stand = { ...stand, geraete: geraete === 'keine' ? [] : (geraete.split(',').filter((g) => g in GERAETE) as GeraetId[]) };
      // und einen vollen Trophäenschrank, `?trophaeen=viele` (Regal und Trophäenfenster)
      if (new URLSearchParams(location.search).get('trophaeen') === 'viele') stand = mitVielenTrophaeen(stand);
      // und die Saison der Kampfliga zu Ende gespielt, `?saison=ende` (Jahresende mit Tabelle und Ligapokal)
      if (new URLSearchParams(location.search).get('saison') === 'ende') stand = mitSaisonende(stand);
      // und einen Ausflug beginnen, `?ausflug=D1:ruinen` (Szene mit Probe, Probe-Fenster)
      const [ausflugDrache, ausflugZiel] = (new URLSearchParams(location.search).get('ausflug') ?? '').split(':');
      if (ausflugDrache && ausflugZiel) {
        try {
          stand = beginneAusflug(stand, ausflugDrache, ausflugZiel).stand;
        } catch (e) {
          console.error(e);
        }
      }
      this.stand = stand;
      this.bericht = d.bericht;
      return;
    }
    const geladen = this.speicher ? ladeSpielstand(this.speicher) : ({ art: 'leer' } as const);
    if (geladen.art === 'geladen') {
      this.stand = geladen.stand;
      this.einstieg = this.leseEinstieg() === false;
      this.bericht = this.leseBericht();
    } else {
      this.stand = kernNeuesSpiel(this.adressSeed ?? zufallsSeed());
      this.einstieg = true;
      this.gruendungAnbieten = this.adressSeed === null;
      if (geladen.art === 'fehler') {
        // Beschädigten Stand nicht stillschweigend überschreiben: als Sicherung ablegen
        try {
          this.speicher?.setItem('drachengestuet.spielstand.beschaedigt', geladen.roh);
        } catch {
          // ignorieren
        }
        this.melde(`Der gespeicherte Spielstand ließ sich nicht laden (${geladen.fehler}). Es beginnt ein neues Spiel.`, 'fehler');
      }
    }
  }

  // ---------------------------------------------------------------- Aktionen

  /**
   * Führt eine Aktion aus, die einen neuen Stand liefert. Bei `Spielfehler` bleibt der Stand
   * unverändert und es erscheint eine Meldung. Liefert, ob die Aktion gelang.
   */
  tue(aktion: (stand: Spielstand) => Spielstand, erfolg?: string): boolean {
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
    const r = this.tueMit((s) => (einzel ? naechsteWoche(s) : kernWeiter(s)));
    if (!r) return null;
    this.bericht = r.bericht;
    try {
      this.speicher?.setItem(BERICHT_SCHLUESSEL, JSON.stringify(r.bericht));
    } catch {
      // ignorieren
    }
    return r;
  }

  /**
   * Gründet ein neues Gestüt (ADR 0031): Urkunde, Voreinstellung, Startweg mit Gründern. Erst hier wird der laufende Stand
   * ersetzt; bei einem Spielfehler bleibt er unberührt und die Meldung erscheint. Liefert, ob es gelang.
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

  /** Lädt einen Spielstand aus Dateitext (`titel`: Name eines vorbereiteten Stands); bei Fehlern bleibt alles, wie es war. */
  ladeAusText(text: string, titel?: string): boolean {
    try {
      this.stand = spielstandAusDatei(text);
      this.bericht = null;
      this.einstiegSchliessen();
      this.melde(titel ? `Spielstand „${titel}“ geladen.` : 'Spielstand geladen.', 'erfolg');
      return true;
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
    if (art !== 'fehler') setTimeout(() => this.entferneMeldung(meldung.id), 6000);
  }

  entferneMeldung(id: number): void {
    this.meldungen = this.meldungen.filter((m) => m.id !== id);
  }

  // ---------------------------------------------------------------- Speichern

  /** Startet das automatische Speichern (einmal beim Start der App aufrufen). */
  autospeichernVerbinden(): () => void {
    const jetztSpeichern = (): void => {
      if (this.speicherTimer) clearTimeout(this.speicherTimer);
      this.speicherTimer = null;
      if (!this.speicher) return;
      const fehler = speichereSpielstand(this.speicher, this.stand);
      if (fehler) this.melde(fehler, 'fehler');
      else this.gesichert = new Date();
    };
    const beimVerlassen = (): void => {
      if (this.speicherTimer) jetztSpeichern();
    };
    window.addEventListener('pagehide', beimVerlassen);
    const aufraeumen = $effect.root(() => {
      $effect(() => {
        void this.stand;
        if (this.speicherTimer) clearTimeout(this.speicherTimer);
        this.speicherTimer = setTimeout(jetztSpeichern, 300);
      });
    });
    return () => {
      aufraeumen();
      window.removeEventListener('pagehide', beimVerlassen);
    };
  }

  private leseEinstieg(): boolean {
    try {
      return this.speicher?.getItem(EINSTIEG_SCHLUESSEL) === '1';
    } catch {
      return false;
    }
  }

  private leseBericht(): Zeitraumbericht | null {
    try {
      const roh = this.speicher?.getItem(BERICHT_SCHLUESSEL);
      const b = roh ? (JSON.parse(roh) as Zeitraumbericht) : null;
      return b && b.bis === this.stand.woche ? b : null;
    } catch {
      return null;
    }
  }

  private schreibeEinstieg(gesehen: boolean): void {
    try {
      if (gesehen) this.speicher?.setItem(EINSTIEG_SCHLUESSEL, '1');
      else this.speicher?.removeItem(EINSTIEG_SCHLUESSEL);
    } catch {
      // ignorieren
    }
  }
}

export const spiel = new Spiel();
