/**
 * Offene Entscheidungen (Vorbereitung für ADR 0013 „Weiter bis zum nächsten Halt“): Was verlangt gerade eine
 * Entscheidung des Spielers? „Weiter“ kann hier anhalten. Reine Abfrage ohne Zufall.
 */
import { BRUT } from './daten/aufzucht.ts';
import { deckruedenDerSaison } from './deckdienst.ts';
import { farbschlagFortschritt } from './farbschlag.ts';
import { eigeneDrachen, idNummer } from './grundlagen.ts';
import { ERWACHSEN_AB_WOCHE, kinderstubeEntscheidungBis } from './kinderstube.ts';
import { offeneReisefragen } from './reisefrage.ts';
import type { Spielstand } from './typen.ts';
import { pruefeVerpaarung } from './verpaarung.ts';

export type EntscheidungsArt = 'eiLagert' | 'namenGeben' | 'kinderstube' | 'verpaarung' | 'zuchtbuch' | 'farbschlag' | 'reisefrage';

export interface OffeneEntscheidung {
  readonly art: EntscheidungsArt;
  readonly text: string;
  /** Ei-, Drachen- oder Brief-ID bzw. beim Farbschlag „Art:Locus:Allel“. */
  readonly bezug: string;
  /** Letzte Woche, in der noch entschieden werden kann (sonst entscheidet das Spiel), oder `null`. */
  readonly frist: number | null;
  /** Läuft die Frist mit dem Ende dieser Woche ab? */
  readonly dringend: boolean;
}

/**
 * Alles, was gerade eine Entscheidung verlangt, dringendes zuerst:
 * - `eiLagert`: ungebrütetes Ei (ins Nest oder an einen Halter; nach zwei Wochen geht es von selbst an einen Halter)
 * - `namenGeben`: unbenannter Schlüpfling
 * - `kinderstube`: erwachsenes Jungtier in der Kinderstube (behalten, vermitteln, verkaufen)
 * - `verpaarung`: legebereites Weibchen mit mindestens einem möglichen Partner (eigenes Männchen, Rückdeckung, Deckrüde)
 * - `zuchtbuch`: ungelesener Schlupfbrief eines lebenden, nicht eingetragenen Schlüpflings (eintragen?)
 * - `farbschlag`: Farbschlag nach dem Wissen des Spielers anmeldbar
 * - `reisefrage`: unbeantwortete Frage von einer Expedition (ohne Antwort bleibt es beim Plan)
 */
export function offeneEntscheidungen(stand: Spielstand): OffeneEntscheidung[] {
  const liste: OffeneEntscheidung[] = [];
  const dringend = (frist: number | null) => frist !== null && frist <= stand.woche;

  for (const e of Object.values(stand.eier).filter((x) => x.zustand === 'gelagert').sort((a, b) => idNummer(a.id) - idNummer(b.id))) {
    const frist = e.gelegt + BRUT.lagerWochen - 1;
    const mutter = stand.drachen[e.mutter]?.rufname ?? e.mutter;
    liste.push({ art: 'eiLagert', text: `Ein Ei von ${mutter} wartet: ins Nest oder zu einem Halter?`, bezug: e.id, frist, dringend: dringend(frist) });
  }
  const eigene = eigeneDrachen(stand).sort((a, b) => idNummer(a.id) - idNummer(b.id));
  for (const d of eigene.filter((x) => !x.benannt)) {
    liste.push({ art: 'namenGeben', text: `${d.name} braucht einen Namen.`, bezug: d.id, frist: null, dringend: false });
  }
  for (const d of eigene.filter((x) => x.status === 'stall' && x.kinderstube && stand.woche - x.geschluepft >= ERWACHSEN_AB_WOCHE)) {
    const frist = kinderstubeEntscheidungBis(d) - 1;
    liste.push({
      art: 'kinderstube', text: `${d.rufname} ist erwachsen: behalten, vermitteln oder verkaufen?`, bezug: d.id, frist, dringend: dringend(frist),
    });
  }
  const maenner = [
    ...eigene.filter((x) => x.geschlecht === 'maennlich').map((x) => x.id),
    ...stand.zucht.zuchtbuch,
    ...deckruedenDerSaison(stand.zufall.seed, stand.woche).map((x) => x.id),
  ];
  for (const w of eigene.filter((x) => x.geschlecht === 'weiblich' && x.status === 'stall')) {
    const partner = maenner.filter((m) => pruefeVerpaarung(stand, w.id, m) === null);
    if (partner.length === 0) continue;
    liste.push({
      art: 'verpaarung', text: `${w.rufname} ist legebereit.`,
      bezug: w.id, frist: null, dringend: false,
    });
  }
  for (const b of stand.post.filter((x) => x.art === 'schlupfbrief' && !x.gelesen && x.drachenId)) {
    const d = stand.drachen[b.drachenId!];
    if (!d || d.status !== 'halter' || stand.zucht.zuchtbuch.includes(d.id)) continue;
    liste.push({ art: 'zuchtbuch', text: `${d.rufname} ist bei einem Halter geschlüpft: ins Zuchtbuch eintragen?`, bezug: b.id, frist: null, dringend: false });
  }
  for (const f of farbschlagFortschritt(stand).filter((x) => x.bereit)) {
    liste.push({
      art: 'farbschlag', text: `Der Farbschlag „${f.auspraegung}“ lässt sich wohl anmelden.`, bezug: `${f.art}:${f.locus}:${f.allel}`,
      frist: null, dringend: false,
    });
  }
  for (const f of offeneReisefragen(stand)) {
    liste.push({ art: 'reisefrage', text: f.anlass, bezug: f.briefId, frist: f.zurueck - 1, dringend: false });
  }
  return liste.sort((a, b) => Number(b.dringend) - Number(a.dringend));
}
