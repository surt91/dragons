/**
 * Die Malerin bei der Arbeit (ADR 0010): malt, was im Spielstand bestellt ist (`atelier.auftrag`), auch wenn das Fenster
 * des Ateliers zu ist, und nach einem Neuladen von vorn. Fertige Entwürfe liegen im Atelier bereit
 * (`atelierDeko.setzeEntwuerfe`). Ist der Spieler nicht dort, schreibt sie ihm.
 */
import {
  type AtelierAuftrag, DEKO_RAUM_AKKUSATIV, erstatteUmdekorieren, liefereEntwuerfe, meldePortraet, sichtbareInfo,
} from '@drachen/kern';
import { untrack } from 'svelte';
import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';
import { atelierDeko } from './atelier-deko.svelte.ts';
import { type BildserverKonfig, bauePortraetPrompt, ladeBildserver, maleDrachenPortraet, speichereBildserver } from './bildserver.ts';
import { speicherePortraet } from './portraetspeicher.ts';
import { oberflaeche } from './oberflaeche.svelte.ts';
import { spiel } from './spiel.svelte.ts';
import { formatGold } from './texte.ts';
import { type DekoZiel, dekoZieleFuerRaum, erzeugeDekoEntwuerfe } from './umdekorieren.ts';

/** Fehler des Bildservers in Worten für den Spieler; die Einzelheiten stehen in der Konsole. */
function malFehler(e: unknown): string {
  console.error(e);
  const text = e instanceof Error ? e.message.replace(/\.$/, '') : String(e);
  return `Die Malerin konnte das Bild nicht fertigstellen (${text}).`;
}

const UMGEBAUT = 'Der Raum sieht nach dem Ausbau anders aus, die Entwürfe passen nicht mehr.';

/** Das bestellte Bild; `undefined`, wenn der Raum es nach einem Ausbau nicht mehr zeigt. */
const zielVon = ({ raum, ansicht }: AtelierAuftrag): DekoZiel | undefined => dekoZieleFuerRaum(spiel.stand, raum).find((z) => z.bildId === ansicht);

interface Arbeit {
  readonly auftrag: AtelierAuftrag;
  readonly abbruch: AbortController;
}

class Atelier {
  /** Eingerichteter Bildserver; `null` = die Malerin ist auf Reisen, ein Auftrag wartet. */
  konfig = $state.raw<BildserverKonfig | null>(ladeBildserver());
  /** Was sie am laufenden Auftrag gerade tut. */
  fortschritt = $state<string | null>(null);
  /** Drache, dessen Porträt sie gerade malt. */
  portraetVon = $state<string | null>(null);
  private arbeit: Arbeit | null = null;

  /** Ab jetzt malt sie, was im Stand bestellt ist. Liefert das Abmelden. */
  verbinde(): () => void {
    return $effect.root(() => {
      $effect(() => {
        // Solange ein anderer Stand geladen wird, bleibt alles, wie es ist
        if (spiel.wechselt) return;
        // In einem verdrängten Tab ändert sich nichts mehr: Dort malt sie nicht weiter
        const auftrag = spiel.verdraengt ? null : (spiel.stand.atelier.auftrag ?? null);
        const konfig = this.konfig;
        untrack(() => this.folge(auftrag, konfig));
      });
    });
  }

  richteServerEin(konfig: BildserverKonfig | null): void {
    speichereBildserver(konfig);
    this.konfig = ladeBildserver();
  }

  private get spielerIstDa(): boolean {
    return oberflaeche.oben?.art === 'atelier';
  }

  private folge(auftrag: AtelierAuftrag | null, konfig: BildserverKonfig | null): void {
    if (this.arbeit && this.arbeit.auftrag === auftrag) return;
    this.arbeit?.abbruch.abort();
    this.arbeit = null;
    this.fortschritt = null;
    if (auftrag && konfig) void this.male({ auftrag, abbruch: new AbortController() }, konfig);
  }

  private async male(arbeit: Arbeit, konfig: BildserverKonfig): Promise<void> {
    this.arbeit = arbeit;
    const { raum, ansicht, beschreibung } = arbeit.auftrag;
    const { signal } = arbeit.abbruch;
    try {
      const ziel = zielVon(arbeit.auftrag);
      if (!ziel) return this.gibZurueck(arbeit, UMGEBAUT, 'info');
      const { entwuerfe } = await erzeugeDekoEntwuerfe(konfig, ziel, beschreibung, {
        signal,
        onFortschritt: (text) => {
          if (!signal.aborted) this.fortschritt = text;
        },
      });
      signal.throwIfAborted();
      // Während sie malte, kann das Gebäude ausgebaut worden sein
      if (!zielVon(arbeit.auftrag)) return this.gibZurueck(arbeit, UMGEBAUT, 'info');
      if (entwuerfe.length > 0) {
        await atelierDeko.setzeEntwuerfe(ansicht, { raum, beschreibung, liste: entwuerfe.map(({ id, seed, blob }) => ({ id, seed, blob })) });
        signal.throwIfAborted();
        spiel.tue((st) => liefereEntwuerfe(st, !this.spielerIstDa), `Die Entwürfe für ${DEKO_RAUM_AKKUSATIV[raum]} sind fertig.`);
      } else {
        this.gibZurueck(arbeit, '„Damit bin ich nicht zufrieden“, sagt die Malerin.', 'info');
      }
    } catch (e) {
      if (!signal.aborted) this.gibZurueck(arbeit, malFehler(e), 'fehler');
    } finally {
      if (this.arbeit === arbeit) {
        this.arbeit = null;
        this.fortschritt = null;
      }
    }
  }

  private gibZurueck({ auftrag }: Arbeit, grund: string, art: 'info' | 'fehler'): void {
    if (!spiel.tue((st) => erstatteUmdekorieren(st, !this.spielerIstDa))) return;
    spiel.melde(auftrag.bezahlt > 0 ? `${grund} Du bekommst ${formatGold(auftrag.bezahlt)} zurück.` : grund, art);
  }

  /** Malt ein Porträt. Scheitert es, erscheint eine Meldung. */
  async malePortraet(drachenId: string): Promise<void> {
    const d = spiel.stand.drachen[drachenId];
    if (!this.konfig || !d || this.portraetVon !== null) return;
    this.portraetVon = drachenId;
    try {
      const info = sichtbareInfo(spiel.stand, drachenId);
      const bild = await maleDrachenPortraet(this.konfig, drachenId, bauePortraetPrompt(kurzname(d), info.art, drachenAussehen(spiel.stand, drachenId)));
      if (!(await speicherePortraet(drachenId, bild))) spiel.melde('Das Porträt ließ sich nicht speichern. Nach dem Neuladen ist es weg.', 'fehler');
      const text = `Das Porträt von ${kurzname(d)} ist fertig.`;
      // Inzwischen kann ein anderer Stand geladen sein
      if (this.spielerIstDa || !spiel.stand.drachen[drachenId]) spiel.melde(text, 'erfolg');
      else spiel.tue((st) => meldePortraet(st, drachenId), text);
    } catch (e) {
      spiel.melde(malFehler(e), 'fehler');
    } finally {
      this.portraetVon = null;
    }
  }
}

export const atelier = new Atelier();
