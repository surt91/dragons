/**
 * Halte nach „Weiter“ (ADR 0013) aus Sicht der Oberfläche (rein, testbar): wohin ein Halt führt, was davon noch offen
 * ist (Hinweis in der Leiste) und wann „Weiter“ besser nachfragt.
 *
 * Der Kern liefert mit `haltInfo` die Anlässe des letzten Anhaltens samt `erledigt` – der Festtag ist erledigt, sobald
 * kein weiterer eigener Drache mehr genannt werden kann und kein selbst geführter Start mehr auf das Minispiel wartet
 * (`festtagErledigt`).
 */
import { type BriefArt, type Halt, type HaltEintrag, type NaechsterAnlass, type Spielstand, festtag, haltInfo, naechsterAnlass, nennungen, offenerSelbstStart, rivalenGestuet } from '@drachen/kern';
import { anzahl } from './texte.ts';
import type { FensterAuftrag, RaumId } from './fenster.ts';

/** Ziel eines Halts: Raum (mit Parameter) und bzw. oder Fenster, dazu die Beschriftung des Knopfs. */
export interface HaltZiel {
  readonly raum?: RaumId;
  readonly parameter?: string;
  readonly fenster?: FensterAuftrag;
  readonly knopf: string;
}

/** Knopf eines Halts, der zu einem Brief führt, nach Art des Briefs. */
const BRIEF_LESEN = {
  schlupfbrief: 'Schlupfbrief lesen', auftrag: 'Auftrag lesen', deckanfrage: 'Anfrage lesen', einladung: 'Einladung lesen',
  urkunde: 'Urkunde ansehen', zeitraum: 'Brief lesen', verband: 'Brief lesen', ehrung: 'Brief lesen', abschied: 'Brief lesen',
  mitteilung: 'Brief lesen', halterbrief: 'Brief lesen', bindungsmoment: 'Brief lesen', unterwegs: 'Merle antworten',
  rueckkehr: 'Brief lesen', rivale: 'Brief lesen', abenteuerbrief: 'Brief lesen', ehreneinladung: 'Einladung lesen', besuch: 'Brief lesen', atelier: 'Brief lesen', vorhaben: 'Brief lesen',
} as const satisfies Record<BriefArt, string>;

/** Was die Statuszeile zu einem offenen Brief sagt, nach Art des Briefs. */
const BRIEF_KURZ = {
  schlupfbrief: 'Schlupfbrief', auftrag: 'Auftrag', deckanfrage: 'Deckanfrage', einladung: 'Einladung', urkunde: 'Urkunde',
  zeitraum: 'Bericht', verband: 'Brief vom Verband', ehrung: 'Ehrung', abschied: 'Abschied', mitteilung: 'Mitteilung', halterbrief: 'Brief eines Halters',
  bindungsmoment: 'Bindungsmoment', unterwegs: 'Frage von unterwegs', rueckkehr: 'Rückkehr', rivale: 'Brief eines Rivalen', abenteuerbrief: 'Brief zum Abenteuer',
  ehreneinladung: 'Einladung', besuch: 'Besuch', atelier: 'Brief vom Atelier', vorhaben: 'Brief zum Vorhaben',
} as const satisfies Record<BriefArt, string>;

/** Wie ein Drache ohne Rufnamen im Satz heißt. */
const OHNE_NAMEN = {
  werfall: 'Schlüpfling', // allein stehend: „Schlüpfling: Kinderstube“
  zu: 'zum Schlüpfling',
  mit: 'mit dem Schlüpfling',
} as const;

/** Rufname, für „zu“ und „mit“ samt Verhältniswort; ohne Rufnamen „zum Schlüpfling“. */
function drachenname(stand: Spielstand, id: string | undefined, satz: keyof typeof OHNE_NAMEN): string {
  const d = id ? stand.drachen[id] : undefined;
  if (!d?.benannt) return OHNE_NAMEN[satz];
  return satz === 'werfall' ? d.rufname : `${satz} ${d.rufname}`;
}

const grossAmAnfang = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Lebt der Drache noch im Gestüt (Stall, Bruthaus, Kinderstube, Sonnenwiese)? */
const imGestuet = (stand: Spielstand, id: string | undefined): boolean => {
  const d = id ? stand.drachen[id] : undefined;
  return !!d && (d.status === 'stall' || d.status === 'ruhestand');
};

/** Wohin ein Halt führt (`ort` und IDs aus dem Kern). */
export function haltZiel(stand: Spielstand, h: Halt): HaltZiel {
  switch (h.ort) {
    case 'jahreszeitplan':
      return { fenster: { art: 'jahreszeit' }, knopf: 'Plan der Jahreszeit' };
    case 'anschlagbrett':
      return { raum: 'stadt', fenster: { art: 'anschlagbrett' }, knopf: 'Zum Anschlagbrett' };
    case 'kinderstube':
      if (h.art === 'namenGeben' && h.drachenId) return { raum: 'bruthaus', fenster: { art: 'name', drachenId: h.drachenId }, knopf: 'Namen geben' };
      return { raum: 'bruthaus', fenster: h.drachenId ? { art: 'kinderstube', drachenId: h.drachenId } : { art: 'kinderstube' }, knopf: h.art === 'kinderstube' ? 'Entscheiden' : 'Zur Kinderstube' };
    case 'bruthaus':
      if (h.eiId) return { raum: 'bruthaus', fenster: { art: 'ei', eiId: h.eiId }, knopf: 'Zum Ei' };
      if (h.art === 'namenGeben' && h.drachenId) return { raum: 'bruthaus', fenster: { art: 'name', drachenId: h.drachenId }, knopf: 'Namen geben' };
      return { raum: 'bruthaus', knopf: 'Ins Bruthaus' };
    case 'box':
      if (!imGestuet(stand, h.drachenId)) return { raum: 'stall', knopf: 'Zum Stall' };
      if (h.art === 'verpaarung') return { raum: 'bruthaus', fenster: { art: 'paarung', mutter: h.drachenId! }, knopf: 'Paarungsbuch' };
      if (h.art === 'namenGeben') return { raum: 'box', parameter: h.drachenId!, fenster: { art: 'name', drachenId: h.drachenId! }, knopf: 'Namen geben' };
      return { raum: 'box', parameter: h.drachenId!, knopf: grossAmAnfang(drachenname(stand, h.drachenId, 'zu')) };
    case 'post':
      if (h.art === 'bindungsmoment' && h.briefId) return { fenster: { art: 'bindungsmoment', briefId: h.briefId }, knopf: 'Moment ansehen' };
      if (h.art === 'abschied' && h.briefId) return { fenster: { art: 'abschied', briefId: h.briefId }, knopf: 'Abschied ansehen' };
      if (h.briefId) {
        const brief = stand.post.find((b) => b.id === h.briefId);
        return { fenster: { art: 'brief', briefId: h.briefId }, knopf: brief ? BRIEF_LESEN[brief.art] : 'Brief lesen' };
      }
      return { fenster: { art: 'post' }, knopf: 'Zur Post' };
    case 'verbandshaus':
      return { raum: 'stadt', fenster: { art: 'farbschlag' }, knopf: 'Farbschlag anmelden' };
    case 'kontor':
      return { raum: 'kontor', fenster: { art: 'finanzen' }, knopf: 'Finanzen ansehen' };
    case 'stall':
      return { raum: 'stall', knopf: 'Zum Stall' };
    case 'rivale':
      return h.rivaleId
        ? { fenster: { art: 'rivalenVorstellung', rivaleId: h.rivaleId }, knopf: 'Begegnung ansehen' }
        : { raum: 'kontor', fenster: { art: 'aktenschrank' }, knopf: 'Aktenschrank' };
    case 'szenario':
      return { fenster: { art: 'szenario' }, knopf: 'Ausgang ansehen' };
    default:
      return h.ort satisfies never;
  }
}

/** Ist ein Halt noch offen (Entscheidung nicht getroffen)? Nachrichten sind nie offen. */
export function istOffen(h: HaltEintrag): boolean {
  return h.entscheidung && !h.erledigt;
}

/** Noch offene Entscheidungen des aktuellen Halts, wichtigste zuerst. */
export function offeneHalte(stand: Spielstand): HaltEintrag[] {
  return haltInfo(stand).halte.filter(istOffen);
}

/** Ein Anlass, bei dem „Weiter“ besser nachfragt: der Grund in Worten und der Weg dorthin. */
export interface Rueckfrage {
  readonly art: 'jahreszeit' | 'festtag' | 'gelege';
  readonly text: string;
  readonly ziel: HaltZiel;
}

/**
 * Wann „Weiter“ nachfragt: Für die Jahreszeit ist noch kein Vorhaben gewählt, am Festtag ist noch niemand genannt
 * (obwohl jemand starten könnte), der selbst geführte Start wartet noch auf das Minispiel (sonst führt ihn das
 * Personal), oder Eier gingen mit der nächsten Woche an einen Halter (Auftraggeber 2026-12-28; alle in einer Frage).
 * Alles andere geht ohne Nachfrage weiter.
 */
export function rueckfragen(stand: Spielstand): Rueckfrage[] {
  const liste: Rueckfrage[] = [];
  const offen = offeneHalte(stand);
  for (const h of offen) {
    const ziel = haltZiel(stand, h);
    if (h.art === 'jahreszeit') liste.push({ art: 'jahreszeit', text: 'Du hast dir für diese Jahreszeit noch nichts vorgenommen.', ziel });
    if (h.art === 'festtag' && h.festtagId) {
      const selbst = offenerSelbstStart(stand, h.festtagId);
      const start = selbst !== null ? stand.wettbewerb.offeneStarts.find((x) => x.id === selbst) : undefined;
      if (start) {
        const mitWem = drachenname(stand, start.drachenId, 'mit');
        liste.push({
          art: 'festtag', text: start.angetreten ? `Dein abgebrochener Lauf ${mitWem} ist noch nicht gewertet.` : `Dein Start ${mitWem} ist noch offen.`,
          ziel: { fenster: { art: 'minispiel', startId: start.id }, knopf: 'Jetzt antreten' },
        });
      } else if (nennungen(stand, h.festtagId).starts.length === 0) {
        liste.push({ art: 'festtag', text: 'Festtag, und noch kein Drache angemeldet.', ziel });
      }
    }
  }
  const eier = offen.filter((h) => h.art === 'gelege' && h.dringend);
  if (eier.length === 1) liste.push({ art: 'gelege', text: 'Ein Ei ohne Nest geht nächste Woche an einen Halter.', ziel: haltZiel(stand, eier[0]!) });
  if (eier.length > 1) {
    liste.push({
      art: 'gelege', text: `${eier.length} Eier ohne Nest gehen nächste Woche an Halter.`,
      ziel: { raum: 'bruthaus', fenster: { art: 'eierkiste' }, knopf: 'Zur Eierkiste' },
    });
  }
  return liste;
}

/** Der nächste Anlass, wie ihn die Statuszeile zeigt, und wohin ein Klick führt. */
export interface LeistenAnlass {
  readonly text: string;
  readonly ziel: HaltZiel;
}

function anlassText(a: NaechsterAnlass): string {
  switch (a.art) {
    case 'festtag':
      return a.inWochen === 0 ? `Diese Woche: ${a.name}` : a.inWochen === 1 ? `${a.name} nächste Woche` : `${a.name} in ${anzahl(a.inWochen, 'Woche', 'Wochen')}`;
    default:
      return a.art satisfies never;
  }
}

function anlassZiel(a: NaechsterAnlass): HaltZiel {
  switch (a.art) {
    case 'festtag': return { raum: 'stadt', fenster: { art: 'anschlagbrett' }, knopf: 'Zum Anschlagbrett' };
    default: return a.art satisfies never;
  }
}

/** Gleiches in einer Liste zusammengefasst: das erste Stück je `schluessel` und wie oft es vorkommt, in der alten Reihenfolge. */
export function zusammengefasst<T>(liste: readonly T[], schluessel: (x: T) => string): { readonly erstes: T; readonly zahl: number }[] {
  const gruppen = new Map<string, { erstes: T; zahl: number }>();
  for (const x of liste) {
    const gruppe = gruppen.get(schluessel(x));
    if (gruppe) gruppe.zahl++;
    else gruppen.set(schluessel(x), { erstes: x, zahl: 1 });
  }
  return [...gruppen.values()];
}

/** Text der offenen Entscheidungen für Statuszeile und Fähnchen der Leiste; Gleiches steht einmal da, mit der Zahl. */
export function offenText(stand: Spielstand, offen: readonly Halt[]): string {
  const texte = zusammengefasst(offen.map((h) => haltKurz(stand, h)), (kurz) => kurz)
    .map(({ erstes: kurz, zahl }) => (zahl === 1 ? kurz : kurz === EI_WARTET ? `${zahl} Eier warten` : `${kurz} (${zahl})`));
  return `Noch offen: ${texte.join(', ')}`;
}

/**
 * Was die Statuszeile zeigt, wenn sie sonst nichts zu sagen hat (Auftraggeber 2026-12-07): die offenen Entscheidungen
 * des letzten Halts (ein Klick öffnet sie wie das Fähnchen), sonst den nächsten Anlass aus dem Kern.
 */
export function leistenAnlass(stand: Spielstand): LeistenAnlass {
  const offen = offeneHalte(stand);
  if (offen.length > 0) return { text: offenText(stand, offen), ziel: { fenster: { art: 'halt' }, knopf: 'Offene Entscheidungen' } };
  const a = naechsterAnlass(stand);
  return { text: anlassText(a), ziel: anlassZiel(a) };
}

const EI_WARTET = 'Ein Ei wartet';

/** Kurzer Text eines Halts für die Leiste (ohne Satzende, höchstens etwa 40 Zeichen). */
export function haltKurz(stand: Spielstand, h: Halt): string {
  switch (h.art) {
    case 'festtag': return h.festtagId ? `Festtag: ${festtagName(h.festtagId)}` : 'Festtag';
    case 'jahreszeit': return 'Plan der Jahreszeit';
    case 'verpaarung': return `${drachenname(stand, h.drachenId, 'werfall')}: Verpaarung`;
    case 'gelege': return EI_WARTET;
    case 'schlupf': return 'Schlupf';
    case 'namenGeben': return 'Namen geben';
    case 'kinderstube': return `${drachenname(stand, h.drachenId, 'werfall')}: Kinderstube`;
    case 'brief': {
      const brief = stand.post.find((b) => b.id === h.briefId);
      return brief ? BRIEF_KURZ[brief.art] : 'Brief';
    }
    case 'farbschlag': return 'Farbschlag anmeldbar';
    case 'warnung': return 'Warnung';
    case 'abschied': return 'Abschied';
    case 'bindungsmoment': return 'Bindungsmoment';
    case 'rueckkehr': return `${drachenname(stand, h.drachenId, 'werfall')}: zurück`;
    case 'rivalenBegegnung': return h.rivaleId ? rivalenGestuet(h.rivaleId) : 'Begegnung';
    case 'szenario': return 'Szenario entschieden';
    default: return h.art satisfies never;
  }
}

function festtagName(id: string): string {
  try {
    return festtag(id).name;
  } catch {
    return id;
  }
}
