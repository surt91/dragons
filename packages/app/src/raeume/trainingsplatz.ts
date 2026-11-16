/**
 * Trainingsplatz (ADR 0022): die gebauten Anlagen als eingesetzte Bildteile je Stufe an ihrem Stellplatz, davor die
 * Coaches ihrer Disziplin. Ungebaute Anlagen erscheinen nicht (dort ist Wiese, kein Hotspot). Klick auf eine Anlage
 * öffnet sie (Übungslauf, Coaches), Klick auf einen Coach seinen Lehrauftrag.
 *
 * Die Coaches stehen hier, sobald die Anlage ihrer Disziplin gebaut ist (`coachesAmPlatz`); der Stall zeigt dann nur
 * die übrigen. Welche Coaches zu einer Anlage gehören, sagt der Kern (`trainingsplatz(stand).anlagen[].coaches`).
 */
import { type AnlageId, type Spielstand, gebaeudeInfo, lehrauftraege, trainingsplatz } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gebaeudeBild } from '../lib/trainingsplatz.ts';
import { erstesBild } from './bilder.ts';
import { PERSON_HOEHE, STELLPLATZ_DER_ANLAGE, TRAININGSPLATZ } from './daten/trainingsplatz.ts';
import { FIGUR_FARBEN, anker, ankerReihe, anzahl, flaeche, grundSzene, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Coaches, die an ihrer gebauten Anlage stehen (Id → Anlage); alle übrigen bleiben im Stall. */
export function coachesAmPlatz(stand: Spielstand): ReadonlyMap<string, AnlageId> {
  const am = new Map<string, AnlageId>();
  for (const a of trainingsplatz(stand).anlagen) {
    if (a.stufe > 0) for (const c of a.coaches) am.set(c.id, a.anlage);
  }
  return am;
}

/** Bild einer Anlage in ihrer Stufe; fehlt es, das der nächstniedrigeren (als Ersatz gekennzeichnet). */
/** Platzhalter für eine Anlage ohne eigenes Bild (Kampfring). */
const PLATZHALTER_ANLAGE = gebaeudeBild('praesentationsring', 1);

export function anlagenBild(anlage: AnlageId, stufe: number): { bild: string; ersatz: boolean } {
  // Platzhalter (Kampf im Kern, Bilder folgen): Solange eine Anlage noch kein Bild hat (der Kampfring), steht dort das Bild
  // der ersten Anlage, als Platzhalter gekennzeichnet (design/beobachtungen/raeume-und-bilder.md).
  return erstesBild(...Array.from({ length: stufe }, (_, i) => gebaeudeBild(anlage, stufe - i)), PLATZHALTER_ANLAGE);
}

export function aufbauenTrainingsplatz(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const platz = trainingsplatz(s);
  const auftraege = lehrauftraege(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  let gebaut = 0;

  for (const a of platz.anlagen) {
    if (a.stufe === 0) continue;
    gebaut++;
    const n = STELLPLATZ_DER_ANLAGE[a.anlage];
    const sa = anker(v, `stellplatz-${n}`);
    const name = gebaeudeInfo(s, a.anlage).stufenName;
    const { bild, ersatz } = anlagenBild(a.anlage, a.stufe);
    // gemalt in situ: jede Stufe steht dort, wo sie auf das Panorama gemalt wurde
    const lageId = `anlage-${a.anlage}-${a.stufe}`;
    const lage = anker(v, lageId);
    const hotspot = { text: `${name} – üben`, aktion: fenster({ art: 'anlage', anlage: a.anlage }), zeiger: 'benutzen' as const };
    objekte.push({
      art: 'bild', id: `anlage-${a.anlage}`, anker: lageId, bild, x: lage.x, y: lage.y, ...(lage.b !== undefined ? { b: lage.b } : {}),
      ...(ersatz ? { platzhalter: true } : {}), schatten: false, hotspot,
    });
    schilder.push({ id: `schild-${a.anlage}`, x: sa.x, y: sa.y + 34, text: name, art: 'holz', hotspot });

    // Coaches der Disziplin vor ihrer Anlage (höchstens so viele, wie Plätze gezeichnet sind)
    ankerReihe(v, `coach-${n}`).forEach((ca, i) => {
      const p = a.coaches[i];
      if (!p) return;
      const auftrag = auftraege.find((x) => x.coachId === p.id);
      objekte.push(requisite({
        id: `coach-${p.id}`, anker: `coach-${n}-${i + 1}`, x: ca.x, y: ca.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
        hotspot: {
          text: auftrag ? `${p.name} lehrt ${auftrag.drache} ${auftrag.technik} – ansehen` : `${p.name} – Lehrauftrag`,
          aktion: fenster({ art: 'lehrauftrag', coachId: p.id }), zeiger: 'sprechen',
        },
      }, { typ: 'figur', name: p.name, farbe: FIGUR_FARBEN[i % FIGUR_FARBEN.length]! }, (ca.h ?? PERSON_HOEHE) * 0.42, ca.h ?? PERSON_HOEHE, `figuren/${p.id}`));
    });
  }

  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const titel = gebaut ? `Trainingsplatz · ${anzahl(gebaut, 'Anlage', 'Anlagen')}` : 'Trainingsplatz';
  const gruss = gebaut ? 'Klicke auf eine Anlage oder einen Coach.' : 'Noch keine Anlage gebaut. Die Baupläne liegen im Kontor.';
  return { ...grundSzene('trainingsplatz', v, s, titel, gruss), objekte, flaechen, schilder };
}

export const TRAININGSPLATZ_RAUM: RaumDef = {
  id: 'trainingsplatz',
  name: 'Trainingsplatz',
  zurueck: () => 'hof',
  leistenEintrag: 'trainingsplatz',
  varianten: [TRAININGSPLATZ],
  variante: () => TRAININGSPLATZ,
  aufbauen: aufbauenTrainingsplatz,
};
