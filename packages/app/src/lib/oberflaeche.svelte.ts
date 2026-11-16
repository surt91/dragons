/**
 * Zustand der Oberfläche (Svelte 5): offene Fenster (Stapel), Statuszeile, Hotspot-Hervorhebung, Editor,
 * „die Zeit läuft“ und der Ablauf eines Spielerzugs: „Weiter“ → Halt-Fenster (Bericht und Anlässe) → zum Anlass.
 * Spielregeln stehen im Kern, der Spielstand in spiel.svelte.ts.
 */
import {
  type Ausfuehrung, type Brief, type Halt, laufenderAusflug, offenerSelbstStart, preiseAmFesttag, pruefeWeiter, ungelesenePost, verpaareDrachen, werteStartAus,
} from '@drachen/kern';
import { type Aktion, type FensterAuftrag, type RaumId, wegklickbar } from './fenster.ts';
import { haltZiel, rueckfragen } from './halte.ts';
import { navigation } from './navigation.svelte.ts';
import { spiel } from './spiel.svelte.ts';
import { bewegungReduziert } from './einstellungen.svelte.ts';

class Oberflaeche {
  /** Offene Fenster, oberstes zuletzt. */
  fenster = $state.raw<FensterAuftrag[]>([]);
  /** Text der Statuszeile beim Überfahren bzw. Fokussieren; `null` = Gruß des Raums. */
  status = $state<string | null>(null);
  /** Alle Hotspots hervorheben (Taste H). */
  hotspotsZeigen = $state(false);
  /** Die Woche läuft gerade (Sanduhr). */
  beschaeftigt = $state(false);
  /** Editor-Modus der Bühne (nur Entwicklung, `?editor`). */
  editor = $state(false);

  get oben(): FensterAuftrag | undefined {
    return this.fenster.at(-1);
  }

  oeffne(f: FensterAuftrag): void {
    this.status = null;
    // dasselbe Fenster nicht doppelt stapeln
    const gleich = (a: FensterAuftrag) => JSON.stringify(a) === JSON.stringify(f);
    this.fenster = [...this.fenster.filter((a) => !gleich(a)), f];
  }

  /** Ersetzt das oberste Fenster (z. B. Post → Brief ohne Rückweg). */
  ersetze(f: FensterAuftrag): void {
    this.fenster = [...this.fenster.slice(0, -1), f];
  }

  schliesse(): void {
    this.fenster = this.fenster.slice(0, -1);
  }

  schliesseAlle(): void {
    this.fenster = [];
  }

  /** Aktion eines Hotspots ausführen: Raum betreten oder Fenster öffnen. */
  fuehreAus(a: Aktion): void {
    if (a.art === 'raum') this.betrete(a.raum, a.parameter);
    else this.oeffne(a.fenster);
  }

  betrete(raum: RaumId, parameter?: string): void {
    this.schliesseAlle();
    this.status = null;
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
    if (bewegungReduziert()) lauf();
    else setTimeout(lauf, 450);
  }

  /**
   * Starts eines Festtags austragen: zuerst der selbst geführte (Rennzeit, Punkte bzw. in der Schau p aus dem
   * Minispiel, falls übergeben). Wartet danach noch ein selbst geführter Start – der Ligakampf, den man zusätzlich selbst
   * kämpfen darf (ADR 0033) –, kommt sein Minispiel; sonst alle übrigen offenen Starts mit dem Personal. Danach das
   * Ergebnisfenster für alle Starts und darüber die Bindungsmomente, die dabei entstanden sind.
   */
  trageAus(festtagId: string, selbst?: { startId: string; ausfuehrung: Ausfuehrung }): void {
    const momente: string[] = [];
    if (selbst) {
      const r = spiel.tueMit((st) => werteStartAus(st, selbst.startId, selbst.ausfuehrung));
      if (r) momente.push(...r.bindungsmomente.map((b) => b.id));
      const naechster = offenerSelbstStart(spiel.stand, festtagId);
      if (naechster) {
        this.ersetzeOderOeffne({ art: 'minispiel', startId: naechster });
        for (const id of momente) this.oeffne({ art: 'bindungsmoment', briefId: id });
        return;
      }
    }
    for (const start of spiel.stand.wettbewerb.offeneStarts.filter((x) => x.festtag === festtagId && x.fuehrung === 'personal')) {
      spiel.tueMit((st) => werteStartAus(st, start.id, 'coach'));
    }
    // Nach Siegen folgt auf das Ergebnis die Preisverleihung (Spieltest 2, Nr. 24): Sie liegt unter dem Ergebnis und
    // erscheint, sobald man es schließt.
    if (preiseAmFesttag(spiel.stand, festtagId).length > 0) {
      this.ersetzeOderOeffne({ art: 'preisverleihung', anlass: { art: 'festtag', festtagId } });
      this.oeffne({ art: 'ergebnis', festtagId });
    } else {
      this.ersetzeOderOeffne({ art: 'ergebnis', festtagId });
    }
    for (const id of momente) this.oeffne({ art: 'bindungsmoment', briefId: id });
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
