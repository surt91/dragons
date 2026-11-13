/**
 * Worker: rechnet Turing-Muster der Drachenhaut (`turing` der Darstellung, rund 0,3 s je Muster) außerhalb des
 * Hauptthreads. Das Ergebnis ist bitgleich; drachenbilder.ts legt es in den Muster-Cache, bevor der Renderer die Teile
 * zeichnet – so hängt die Oberfläche nicht, wenn ein Raum viele Drachen aufbaut.
 */
import type { MusterTyp } from '@drachen/kern';
import { turing } from '@drachen/darstellung';

interface Auftrag {
  nr: number;
  typ: MusterTyp;
  seed: number;
}

self.onmessage = (e: MessageEvent<Auftrag>): void => {
  const { nr, typ, seed } = e.data;
  const feld = turing(typ, seed, { cache: false });
  (self as unknown as Worker).postMessage({ nr, daten: feld.daten, breite: feld.breite, hoehe: feld.hoehe }, [feld.daten.buffer]);
};
