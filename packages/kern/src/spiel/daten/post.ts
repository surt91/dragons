/**
 * Post (raumansichten.md, Kontor): wie viele Briefe der Poststapel aufhebt und in welchem Ton welche Briefart
 * geschrieben ist.
 */
import type { BriefArt, BriefTon, Streckenprofil, Zielbahn } from '../typen.ts';
import { RIVALEN_POST } from './rivalen.ts';

/** Höchstzahl gespeicherter Briefe; ältere gelesene fallen zuerst heraus. */
export const POST_MAX = 200;

/**
 * Höchstzahl der Berichte über einen Zeitraum (etwa ein Jahr Halte): Ältere fallen heraus (zuerst gelesene), damit
 * die Routine die übrige Post nicht verdrängt.
 */
export const ZEITRAUM_BRIEFE_MAX = 30;

/** Höchstzahl gespeicherter Briefe, mit denen sich ein Besuch ankündigt (ADR 0054). */
export const BESUCH_BRIEFE_MAX = 4;

/**
 * Einladungen zu Festtagen, die mindestens so viele Wochen zurückliegen (ein Spieljahr), fallen aus dem Poststapel:
 * Sie gehören zu einem vergangenen Festtag; Urkunden und Ergebnisse bleiben.
 */
export const EINLADUNG_AUFBEWAHREN_WOCHEN = 24;

/**
 * Ton je Briefart (Entscheidung des Auftraggebers vom 2026-11-13): Sehr offizielle Briefe siezen und sind gehoben
 * formuliert; alltägliche Post duzt. In keinem Brief steht Umgangssprache. Die einzige Stelle, an der der Ton
 * festgelegt wird; `schreibeBrief` setzt ihn an jeden neuen Brief.
 */
export const BRIEF_TON: Readonly<Record<BriefArt, { readonly ton: BriefTon; readonly grund: string }>> = {
  urkunde: { ton: 'amtlich', grund: 'Urkunde des Festkomitees über einen Sieg oder des Verbands über einen Farbschlag.' },
  ehrung: { ton: 'amtlich', grund: 'Ehrung des Verbands in der Jahreswertung der Gestüte.' },
  verband: { ton: 'amtlich', grund: 'Bescheid des Verbands: Eintragung, Jahresbeitrag, Ablehnung eines Farbschlags.' },
  einladung: { ton: 'alltag', grund: 'Einladung zum Fest; das Festkomitee lädt herzlich ein, nicht förmlich.' },
  schlupfbrief: { ton: 'alltag', grund: 'Ein Halter schreibt persönlich vom Schlupf.' },
  halterbrief: { ton: 'alltag', grund: 'Ein Halter erzählt vom Erfolg seines Drachen.' },
  abschied: { ton: 'alltag', grund: 'Stallbursche oder Halter schreiben persönlich vom Abschied.' },
  zeitraum: { ton: 'alltag', grund: 'Bericht des Stallburschen über die letzten Wochen.' },
  mitteilung: { ton: 'alltag', grund: 'Willkommensbrief des Stallburschen, kein Schreiben des Verbands.' },
  bindungsmoment: { ton: 'alltag', grund: 'Szene aus dem Lebensbuch, nah und persönlich.' },
  unterwegs: { ton: 'alltag', grund: 'Die Kundschafterin schreibt von einer Expedition, unterwegs mit deinem Drachen.' },
  rueckkehr: { ton: 'alltag', grund: 'Die Kundschafterin erzählt von der Rückkehr einer Expedition.' },
  rivale: { ton: 'alltag', grund: 'Ein Züchter eines Rivalen-Gestüts schreibt persönlich, von Gestüt zu Gestüt.' },
  auftrag: { ton: 'alltag', grund: 'Ein Kunde wünscht sich einen bestimmten Drachen aus dem Gestüt.' },
  deckanfrage: { ton: 'alltag', grund: 'Ein befreundetes Gestüt fragt nach einem Deckdienst.' },
  abenteuerbrief: { ton: 'alltag', grund: 'Persönlicher Brief aus einem Abenteuer, etwa von Odila oder Postmeister Fritz.' },
  besuch: { ton: 'alltag', grund: 'Ein Gast kündigt seinen Besuch an, persönlich.' },
  atelier: { ton: 'alltag', grund: 'Die Malerin meldet, dass Entwürfe oder ein Porträt fertig sind.' },
  vorhaben: { ton: 'alltag', grund: 'Der Stallbursche erzählt, was aus dem Vorhaben der Jahreszeit geworden ist.' },
  ehreneinladung: { ton: 'amtlich', grund: 'Einladung des Königshauses an einen Drachen und seinen Züchter.' },
};

/**
 * Einladung zum Festtag (Spieltest 2, Nr. 23): Anfang je Fest (`FesttagDef.einladung`), dann ein Höhepunkt – je
 * Einladung eine andere Disziplin, der Reihe nach über Festtage und Jahre, mit dem, was an diesem Festtag gilt –, ein
 * Schluss und der Gruß des Festkomitees. Keine Regeln und keine Zahlen: Startgebühr, Ruf und Ligen stehen am
 * Anschlagbrett. Vorläufig, abzunehmen.
 */
export const EINLADUNG = {
  hoehepunkt: {
    schau: 'In der Schau treten diesmal wieder alle Arten und Mischlinge an. Die Richter freuen sich auf deine schönsten Tiere.',
    rennen: {
      sprint: 'Das Rennen ist diesmal ein kurzer Sprint über die Festwiese, da geht es um jeden Flügelschlag.',
      langstrecke: 'Das Rennen führt diesmal über die Langstrecke, einmal um den Mühlteich und zurück.',
      bergpass: 'Das Rennen geht diesmal über den Bergpass, und die Zuschauer stehen dicht am Weg.',
    },
    zielschiessen: {
      scheiben: 'Am Schießstand hängen diesmal kleine Scheiben. Wer eine ruhige Hand hat, ist im Vorteil.',
      weite: 'Am Schießstand stehen die Ziele diesmal am anderen Ende der Wiese.',
      kruege: 'Am Schießstand warten diesmal Tonkrüge, und das Scheppern hört man bis ins Dorf.',
    },
    kampf: 'Im Kampfring steht wieder ein Spieltag der Kampfliga an. Die Bänder sind schon genäht.',
    kampfturnier: 'Im Kampfring steht diesmal das große K.-o.-Turnier an. Gekämpft wird ohne Bänder und ohne Pause, bis einer zu Boden sinkt.',
  },
  schluss: [
    'Wir freuen uns auf dich und deine Drachen.',
    'Komm früh, die besten Plätze am Zaun sind schnell vergeben.',
    'Für Speis und Trank ist gesorgt, für gutes Wetter beten wir.',
    'Bring deine Drachen mit und alle, die zuschauen wollen.',
  ],
  gruss: 'Herzliche Grüße',
} as const satisfies {
  readonly hoehepunkt: {
    readonly schau: string;
    readonly rennen: Readonly<Record<Streckenprofil, string>>;
    readonly zielschiessen: Readonly<Record<Zielbahn, string>>;
    readonly kampf: string;
    readonly kampfturnier: string;
  };
  readonly schluss: readonly [string, ...string[]];
  readonly gruss: string;
};

/** Briefschluss des Stallburschen (Willkommen, Abschied): Gruß und Unterschrift; der Absender bleibt `ABSENDER.stallbursche`. */
export const JOST_BRIEF = { gruss: 'Herzliche Grüße aus dem Stall', abschied: 'In stiller Trauer', name: 'Jost' } as const;

/** Grußformel unter amtlichen Briefen des Verbands. */
export const AMTLICHER_GRUSS = 'Mit vorzüglicher Hochachtung';

/** Art der Anrede am Anfang eines Briefs (Spieltest 2, Nr. 15; Züchtername aus der Gründungsurkunde). */
export type BriefAnredeArt = 'amtlich' | 'alltag' | 'willkommen' | 'keine';

/**
 * Welche Anrede eine Briefart bekommt – vollständig über alle Briefarten.
 * - `amtlich`: förmliche Anrede des Verbands (mit Züchtername oder an die Leitung des Gestüts).
 * - `alltag`: persönliche Anrede (mit Züchtername, sonst „Liebe Freunde vom …“).
 * - `willkommen`: persönliche Anrede nur, wenn ein Züchtername eingetragen ist (sonst begrüßt schon „Willkommen auf dem …!“).
 * - `keine`: Urkunden, Ehrungen, Kurzberichte und Bindungsmomente tragen keine Briefanrede.
 */
export const BRIEF_ANREDE = {
  urkunde: 'keine',
  ehrung: 'keine',
  verband: 'amtlich',
  einladung: 'alltag',
  schlupfbrief: 'alltag',
  halterbrief: 'alltag',
  abschied: 'alltag',
  zeitraum: 'keine',
  mitteilung: 'willkommen',
  bindungsmoment: 'keine',
  unterwegs: 'alltag',
  rueckkehr: 'alltag',
  rivale: 'alltag',
  auftrag: 'alltag',
  deckanfrage: 'alltag',
  abenteuerbrief: 'alltag',
  ehreneinladung: 'amtlich',
  besuch: 'alltag',
  atelier: 'alltag',
  vorhaben: 'keine',
} as const satisfies Readonly<Record<BriefArt, BriefAnredeArt>>;

/** Vorlagen für die Briefanrede (`{zuechter}` aus der Gründungsurkunde, `{gestuet}` Gestütsname). */
export const BRIEF_ANREDEN = {
  amtlichMitName: 'Guten Tag, {zuechter},',
  amtlichOhneName: 'Sehr geehrte Leitung des Gestüts {gestuet},',
  alltagMitName: 'Guten Tag, {zuechter},',
  alltagOhneName: 'Liebe Freunde vom {gestuet},',
} as const;

/**
 * Stapel im Poststapel: Jeder hat eine eigene Grenze und eigene Kennungen (`B<Woche>-<Zeichen><n>`). Briefe der
 * Rivalen (ADR 0027) liegen in einem eigenen Stapel; so verdrängen sie keine andere Post und verschieben keine Kennung,
 * und ein Spiel verläuft mit ihnen wie ohne sie. Ebenso die Ankündigungen von Besuchen (ADR 0054).
 */
export type Poststapel = 'post' | 'rivalen' | 'besuche';

export const POSTSTAPEL = {
  post: { hoechstens: POST_MAX, kennung: '' },
  rivalen: { hoechstens: RIVALEN_POST.aufbewahren, kennung: 'R' },
  besuche: { hoechstens: BESUCH_BRIEFE_MAX, kennung: 'G' },
} as const satisfies Readonly<Record<Poststapel, { readonly hoechstens: number; readonly kennung: string }>>;

/** In welchem Stapel eine Briefart liegt. Vollständig über alle Briefarten. */
export const BRIEF_STAPEL = {
  urkunde: 'post', ehrung: 'post', verband: 'post', einladung: 'post', schlupfbrief: 'post', halterbrief: 'post', abschied: 'post',
  zeitraum: 'post', mitteilung: 'post', bindungsmoment: 'post', unterwegs: 'post', rueckkehr: 'post',
  rivale: 'rivalen',
  auftrag: 'post',
  deckanfrage: 'post',
  abenteuerbrief: 'post',
  ehreneinladung: 'post',
  besuch: 'besuche',
  atelier: 'post',
  vorhaben: 'post',
} as const satisfies Readonly<Record<BriefArt, Poststapel>>;
