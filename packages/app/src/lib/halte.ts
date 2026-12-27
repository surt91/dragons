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
  mitteilung: 'Brief lesen', halterbrief: 'Brief lesen', bindungsmoment: 'Brief lesen', unterwegs: 'Brief lesen',
  rueckkehr: 'Brief lesen', rivale: 'Brief lesen', abenteuerbrief: 'Brief lesen', ehreneinladung: 'Einladung lesen', besuch: 'Brief lesen', atelier: 'Brief lesen', vorhaben: 'Brief lesen',
} as const satisfies Record<BriefArt, string>;

const name = (stand: Spielstand, id: string | undefined): string => {
  const d = id ? stand.drachen[id] : undefined;
  return d ? (d.benannt ? d.rufname : 'den Schlüpfling') : 'den Drachen';
};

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
      return { raum: 'box', parameter: h.drachenId!, knopf: `Zu ${name(stand, h.drachenId)}` };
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

/** Ein Anlass, bei dem „Weiter“ besser nachfragt, mit dem Grund in Worten. */
export interface Rueckfrage {
  readonly halt: HaltEintrag;
  readonly text: string;
}

/**
 * Wann „Weiter“ nachfragt: Für die Jahreszeit ist noch kein Vorhaben gewählt, am Festtag ist noch niemand genannt
 * (obwohl jemand starten könnte), oder der selbst geführte Start wartet noch auf das Minispiel (sonst führt ihn das
 * Personal). Alles andere geht ohne Nachfrage weiter.
 */
export function rueckfragen(stand: Spielstand): Rueckfrage[] {
  const liste: Rueckfrage[] = [];
  for (const h of haltInfo(stand).halte) {
    if (!istOffen(h)) continue;
    if (h.art === 'jahreszeit') liste.push({ halt: h, text: 'Du hast dir für diese Jahreszeit noch nichts vorgenommen.' });
    if (h.art === 'festtag' && h.festtagId) {
      const selbst = offenerSelbstStart(stand, h.festtagId);
      const start = selbst !== null ? stand.wettbewerb.offeneStarts.find((x) => x.id === selbst) : undefined;
      if (start) {
        const wer = name(stand, start.drachenId);
        liste.push({ halt: h, text: start.angetreten ? `Dein abgebrochener Lauf mit ${wer} ist noch nicht gewertet.` : `Dein Start mit ${wer} ist noch offen.` });
      } else if (nennungen(stand, h.festtagId).starts.length === 0) {
        liste.push({ halt: h, text: 'Festtag, und noch kein Drache angemeldet.' });
      }
    }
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

/** Text der offenen Entscheidungen für Statuszeile und Fähnchen der Leiste. */
export function offenText(stand: Spielstand, offen: readonly Halt[]): string {
  return `Noch offen: ${offen.map((h) => haltKurz(stand, h)).join(', ')}`;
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

/** Kurzer Text eines Halts für die Leiste (ohne Satzende, höchstens etwa 40 Zeichen). */
export function haltKurz(stand: Spielstand, h: Halt): string {
  switch (h.art) {
    case 'festtag': return h.festtagId ? `Festtag: ${festtagName(h.festtagId)}` : 'Festtag';
    case 'jahreszeit': return 'Plan der Jahreszeit';
    case 'verpaarung': return `${name(stand, h.drachenId)}: Verpaarung`;
    case 'gelege': return 'Ein Ei wartet';
    case 'schlupf': return 'Schlupf';
    case 'namenGeben': return 'Namen geben';
    case 'kinderstube': return `${name(stand, h.drachenId)}: Kinderstube`;
    case 'brief': return 'Schlupfbrief';
    case 'farbschlag': return 'Farbschlag anmeldbar';
    case 'warnung': return 'Warnung';
    case 'abschied': return 'Abschied';
    case 'bindungsmoment': return 'Bindungsmoment';
    case 'rueckkehr': return `${name(stand, h.drachenId)}: zurück`;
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
