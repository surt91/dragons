/**
 * Zustand der Oberfläche (Svelte 5): offene Fenster (Stapel), Statuszeile, Hotspot-Hervorhebung, Editor,
 * „die Zeit läuft“ und der Ablauf eines Spielerzugs: „Weiter“ → Halt-Fenster (Bericht und Anlässe) → zum Anlass.
 * Spielregeln stehen im Kern, der Spielstand in spiel.svelte.ts.
 */
import {
  type Ausfuehrung, type Brief, type Halt, type RivaleId, type RivalenErstbegegnung, laufenderAusflug, offenerSelbstStart, preiseAmFesttag,
  pruefeWeiter, ungelesenePost, verpaareDrachen, werteStartAus, werteTurnierRundeAus,
} from '@drachen/kern';
import { type Aktion, type FensterAuftrag, type RaumId, fensterSchluessel, wegklickbar } from './fenster.ts';
import { haltZiel, rueckfragen } from './halte.ts';
import { navigation } from './navigation.svelte.ts';
import { spiel } from './spiel.svelte.ts';
import { bewegungReduziert, einstellungen } from './einstellungen.svelte.ts';
import { klang } from './klang.ts';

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
  /** Schließen-Logik des gezeigten Fensters (`meldeSchliessweg`); sie gilt nur, solange dieses Fenster oben liegt. */
  private schliessweg: { readonly schluessel: string; readonly schliessen: () => void } | null = null;

  get oben(): FensterAuftrag | undefined {
    return this.fenster.at(-1);
  }

  oeffne(f: FensterAuftrag): void {
    this.status = null;
    // dasselbe Fenster nicht doppelt stapeln
    const gleich = (a: FensterAuftrag) => fensterSchluessel(a) === fensterSchluessel(f);
    this.fenster = [...this.fenster.filter((a) => !gleich(a)), f];
    klang.spiele(f.art === 'preisverleihung' ? 'erfolg' : 'blatt', einstellungen.ton);
  }

  /** Ersetzt das oberste Fenster (z. B. Post → Brief ohne Rückweg). */
  ersetze(f: FensterAuftrag): void {
    this.fenster = [...this.fenster.slice(0, -1), f];
    klang.spiele('blatt', einstellungen.ton);
  }

  /**
   * Das gezeigte Fenster meldet an, was beim Schließen geschieht (`Fenster.svelte`, `onschliessen`). Liefert die
   * Abmeldung; sie lässt die Logik eines Fensters stehen, das inzwischen nachgerückt ist.
   */
  meldeSchliessweg(schliessen: () => void): () => void {
    if (!this.oben) throw new Error('Ein Fenster meldet seinen Schließweg an, aber keines ist offen.');
    const weg = { schluessel: fensterSchluessel(this.oben), schliessen };
    this.schliessweg = weg;
    return () => {
      if (this.schliessweg === weg) this.schliessweg = null;
    };
  }

  /**
   * Der eine Weg, auf dem der Spieler das oberste Fenster schließt: Schließkreuz, Esc und Klick daneben. Es gilt die
   * Logik, die das Fenster angemeldet hat. Hat das oberste Fenster keine (es wird noch aufgebaut), geht es einfach zu.
   */
  schliesseOberstes(): void {
    if (!this.oben) return;
    if (this.schliessweg?.schluessel === fensterSchluessel(this.oben)) this.schliessweg.schliessen();
    else this.schliesse();
  }

  /** Nimmt das oberste Fenster vom Stapel, ohne dessen Schließen-Logik (die ruft selbst hierher). */
  schliesse(): void {
    if (this.fenster.length > 0) klang.spiele('zu', einstellungen.ton);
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
   * kämpfen darf (ADR 0033) –, kommt sein Minispiel; sonst alle übrigen offenen Starts mit dem Personal. Danach das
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
      const naechster = offenerSelbstStart(spiel.stand, festtagId);
      if (naechster) {
        this.ersetzeOderOeffne({ art: 'minispiel', startId: naechster });
        for (const id of momente) this.oeffne({ art: 'bindungsmoment', briefId: id });
        return;
      }
    }
    this.schliesseFesttagAb(festtagId, momente);
  }

  /** Wertet eine einzelne Turnierrunde aus; liefert `true`, wenn der Drache weiterkommt und das nächste Match ansteht. */
  werteTurnierRunde(festtagId: string, startId: string, ausfuehrung: Ausfuehrung): boolean {
    const r = spiel.tueMit((st) => werteTurnierRundeAus(st, startId, ausfuehrung));
    if (!r) return false;
    if (r.weiter) return true;
    const momente = r.bindungsmomente.map((b) => b.id);
    this.merkeVorstellungen(r.neueRivalen);
    const naechster = offenerSelbstStart(spiel.stand, festtagId);
    if (naechster) {
      this.ersetzeOderOeffne({ art: 'minispiel', startId: naechster });
      for (const id of momente) this.oeffne({ art: 'bindungsmoment', briefId: id });
      return false;
    }
    this.schliesseFesttagAb(festtagId, momente);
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
