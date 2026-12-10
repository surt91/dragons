/**
 * Händlerhof: Die Drachenhändlerin zeigt ihr Angebot im Gehege – 2 bis 4 Drachen groß im Bild (Raumklasse `nah`,
 * drachenmassstab.ts), die Händlerin als Figur vor ihrer Drachenscheune; Drachen sind größer als Menschen. Jeder Drache und die Händlerin öffnen das
 * Händler-Fenster; der Ausgang führt zurück auf den Markt.
 *
 * Tiere seltener Arten (Lindwurm, Himmelsdrache; `SPIEL_ART[art].verbreitung`) stehen vorn auf den ersten Plätzen. Bringt die Händlerin
 * mehr Tiere, als Plätze im Gehege sind, warten die übrigen in der Scheune; das Fenster zeigt alle.
 */
import { type Angebot, aussehenVon } from '@drachen/kern';
import { seltenZuerst } from '../lib/zucht.ts';
import { MENSCH_IN_DRACHENRAEUMEN } from './drachenmassstab.ts';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { HAENDLERHOF } from './daten/haendlerhof.ts';
import { anker, ankerReihe, artVon, flaeche, gold, grundSzene, massstabFuer, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schatten, Schild, Szene, Variante } from './typen.ts';

/**
 * Licht von vorn oben links: Die Schlagschatten fallen nach rechts hinten ins Gehege, Drache und Händlerin verdecken sie
 * zum Teil. Rieke zeichnet die Bühne denselben Schatten wie den Drachen; ihr Schattenbild aus dem Ebenenpaar läge ganz
 * unter der Figur (`schattenEbene: false`).
 */
const DRACHENSCHATTEN: Schatten = { breite: 0.62, hoehe: 0.1, deckung: 0.5, schlag: { richtung: 'hinten', stauchung: 0.3, scher: 55, weich: 4, deckung: 0.3 } };
const RIEKES_SCHATTEN: Schatten = { breite: 0.9, hoehe: 0.12, deckung: 0.45, schlag: { richtung: 'hinten', stauchung: 0.3, scher: 55, weich: 3, deckung: 0.3 } };

function aufbauenHaendlerhof(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const haendler = fenster({ art: 'haendler' });

  const plaetze = ankerReihe(v, 'platz');
  const gehege = imGehege(s.markt.angebot, plaetze.length);
  gehege.forEach((a, i) => {
    const p = plaetze[i]!;
    const d = a.drache;
    objekte.push({
      art: 'drache', id: `angebot-${a.id}`, anker: `platz-${i + 1}`, drachenId: d.id, aussehen: aussehenVon(d, s.woche),
      pose: 'stehend', x: p.x, y: p.y, massstab: massstabFuer(v, d, p), ausrichten: 'mitte', spiegeln: i % 2 === 1,
      schatten: DRACHENSCHATTEN,
      hotspot: {
        text: `${artVon(d)}, ${d.geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}, ${gold(a.preis)} – handeln`,
        aktion: haendler, zeiger: 'sprechen',
      },
    });
  });

  const ha = anker(v, 'haendlerin');
  objekte.push(requisite({
    id: 'haendlerin', anker: 'haendlerin', x: ha.x, y: ha.y, schatten: RIEKES_SCHATTEN, schattenEbene: false,
    hotspot: { text: `Drachenhändlerin Rieke – handeln`, aktion: haendler, zeiger: 'sprechen' },
  }, { typ: 'figur', name: 'Händlerin Rieke', farbe: '#7a3a2a' }, (ha.h ?? MENSCH_IN_DRACHENRAEUMEN) * 0.42, ha.h ?? MENSCH_IN_DRACHENRAEUMEN, 'figuren/haendlerin'));
  flaechen.push({ id: 'scheune', punkte: flaeche(v, 'scheune'), hotspot: { text: 'Scheune – Drachen verkaufen', aktion: haendler, zeiger: 'sprechen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Zurück auf den Markt', aktion: zumRaum('stadt'), zeiger: 'gehen' } });

  return { ...grundSzene('haendlerhof', v, s, 'Händlerhof · Drachenhändlerin Rieke'), objekte, flaechen, schilder };
}

/** Angebote im Gehege: Tiere seltener Arten zuerst (vorn auf dem ersten Platz), sonst in der Reihenfolge des Angebots. */
export function imGehege(angebot: readonly Angebot[], plaetze: number): Angebot[] {
  return seltenZuerst(angebot, (a) => a.drache.artanteile).slice(0, plaetze);
}

export const HAENDLERHOF_RAUM: RaumDef = {
  id: 'haendlerhof',
  name: 'Händlerhof',
  // ein Hof am Markt: zurück in die Stadt, die bleibt in der Leiste hervorgehoben
  zurueck: () => 'stadt',
  leistenEintrag: 'stadt',
  varianten: [HAENDLERHOF],
  variante: () => HAENDLERHOF,
  aufbauen: aufbauenHaendlerhof,
};
