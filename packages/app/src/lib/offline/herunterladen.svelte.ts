/**
 * „Für unterwegs“ (Menü → Einstellungen): lädt alle Bilder, alle Stimmen oder die Musik in die Ablage (ADR 0069). Läuft weiter,
 * wenn das Menü zugeht; was da ist, bleibt da, ein neuer Anlauf holt nur den Rest.
 */
import { bitteUmDauerspeicher } from '../dauerspeicher.ts';
import { DATEIEN_ABLAGE, DATEILISTE, type Dateiliste, PAKETE, type Paket, type Paketstand, paketstand } from './ablage.ts';

const GLEICHZEITIG = 6;

export type Ladefehler = 'platz' | 'netz';

const adresse = (name: string): string => new URL(name, document.baseURI).href;

class Herunterladen {
  stand = $state.raw<Readonly<Record<Paket, Paketstand>> | null>(null);
  laeuft = $state<Paket | null>(null);
  fehler = $state<Ladefehler | null>(null);
  /** Anteil 0–1 des laufenden Pakets, nach Bytes. */
  anteil = $state(0);
  private liste: Dateiliste | null = null;
  private abbruch: AbortController | null = null;

  async pruefe(): Promise<void> {
    try {
      this.liste ??= (await (await fetch(adresse(DATEILISTE))).json()) as Dateiliste;
      const wurzel = new URL('.', document.baseURI).href;
      const vorhanden = new Set((await (await caches.open(DATEIEN_ABLAGE)).keys()).map((r) => r.url.slice(wurzel.length)));
      const liste = this.liste;
      this.stand = Object.fromEntries(PAKETE.map((p) => [p, paketstand(liste[p], vorhanden)])) as Record<Paket, Paketstand>;
    } catch (e) {
      console.warn('Stand der Ablage nicht lesbar', e);
      this.fehler ??= 'netz';
    }
  }

  async lade(paket: Paket): Promise<void> {
    if (this.laeuft) return;
    this.laeuft = paket;
    this.fehler = null;
    this.anteil = 0;
    const lauf = (this.abbruch = new AbortController());
    try {
      await this.pruefe();
      if (!this.stand) return;
      const { fehlt, fehltBytes } = this.stand[paket];
      // Firefox fragt den Spieler; darauf wartet das Herunterladen nicht
      void bitteUmDauerspeicher();
      const platz = await navigator.storage?.estimate?.();
      if (platz?.quota !== undefined && platz.quota - (platz.usage ?? 0) < fehltBytes) {
        this.fehler = 'platz';
        return;
      }
      const ablage = await caches.open(DATEIEN_ABLAGE);
      const offen = [...fehlt];
      let geholt = 0;
      const arbeite = async (): Promise<void> => {
        for (let d = offen.shift(); d && !lauf.signal.aborted; d = offen.shift()) {
          const antwort = await fetch(adresse(d[0]), { signal: lauf.signal, priority: 'low' });
          if (!antwort.ok) throw new Error(`${d[0]}: ${antwort.status}`);
          await ablage.put(adresse(d[0]), antwort);
          geholt += d[1];
          this.anteil = geholt / fehltBytes;
        }
      };
      await Promise.all(Array.from({ length: GLEICHZEITIG }, arbeite));
    } catch (e) {
      if (!lauf.signal.aborted) {
        console.warn('Herunterladen abgebrochen', e);
        this.fehler = e instanceof DOMException && e.name === 'QuotaExceededError' ? 'platz' : 'netz';
      }
      // die übrigen Ladungen dieses Laufs nicht weiterlaufen lassen
      lauf.abort();
    } finally {
      await this.pruefe();
      this.laeuft = null;
    }
  }

  brichAb(): void {
    this.abbruch?.abort();
  }
}

export const herunterladen = new Herunterladen();
