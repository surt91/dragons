/**
 * Worker: rechnet Turing-Muster der Drachenhaut (`turing` der Darstellung, rund 0,3 s je Muster) außerhalb des
 * Hauptthreads. Das Ergebnis ist bitgleich; drachenbilder.ts legt es in den Muster-Cache, bevor der Renderer die Teile
 * zeichnet – so hängt die Oberfläche nicht, wenn ein Raum viele Drachen aufbaut. drachenbilder.ts hält mehrere solche
 * Worker, schickt jedem immer nur einen Auftrag und wählt den nächsten nach Vorrang (Bilder in Fenstern vor Figuren im
 * Raum).
 */
import type { MusterTyp } from '@drachen/kern';
import { turing } from '@drachen/darstellung';

interface Auftrag {
  typ: MusterTyp;
  seed: number;
}

self.onmessage = (e: MessageEvent<Auftrag>): void => {
  const { typ, seed } = e.data;
  const feld = turing(typ, seed, { cache: false });
  (self as unknown as Worker).postMessage({ daten: feld.daten, breite: feld.breite, hoehe: feld.hoehe }, [feld.daten.buffer]);
};
