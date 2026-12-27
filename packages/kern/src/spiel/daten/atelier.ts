/** Atelier der Malerin (ADR 0010): Texte ihrer Briefe. */
import type { AtelierBriefziel, DekoRaumId } from '../typen.ts';

/** „Entwürfe für …“: jeder umdekorierbare Raum im Satz. */
export const DEKO_RAUM_AKKUSATIV = {
  kontor: 'dein Kontor',
  stall: 'deinen Stall',
  bruthaus: 'dein Bruthaus',
  labor: 'dein Labor',
  box: 'deine Boxen',
  trainingsplatz: 'deinen Trainingsplatz',
  trophaeenzimmer: 'dein Trophäenzimmer',
} as const satisfies Readonly<Record<DekoRaumId, string>>;

/** Briefe der Malerin je Anlass; `{name}` ist der Raum (`DEKO_RAUM_AKKUSATIV`) bzw. der Rufname. Vorläufig, abzunehmen. */
export const ATELIER_BRIEF = {
  absender: 'Die Malerin',
  gruss: 'Herzliche Grüße aus dem Atelier',
  anlass: {
    entwuerfe: {
      betreff: 'Deine Entwürfe sind fertig',
      text: 'die Entwürfe für {name|deinen Raum} sind trocken und lehnen bei mir an der Wand. Komm vorbei und such dir einen aus. Ich hebe sie auf, bis du dich entschieden hast.',
    },
    ohneEntwurf: {
      betreff: 'Diesmal ohne Entwurf',
      text: 'an den Entwürfen für {name|deinen Raum} habe ich lange gesessen, aber zufrieden bin ich mit keinem. So etwas gebe ich nicht aus der Hand. Versuch es gern noch einmal, vielleicht mit einem anderen Wunsch.',
    },
    portraet: {
      betreff: 'Das Porträt von {name} ist fertig',
      text: 'das Porträt von {name|deinem Drachen} ist trocken. Komm vorbei und sieh es dir an.',
    },
  },
} as const satisfies {
  readonly absender: string;
  readonly gruss: string;
  readonly anlass: Readonly<Record<AtelierBriefziel['art'], { readonly betreff: string; readonly text: string }>>;
};
