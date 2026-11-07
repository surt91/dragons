/**
 * Händlerhof: Die Drachenhändlerin zeigt ihr Angebot im Gehege – 2 bis 4 Drachen groß im Bild (Raumklasse `nah`,
 * drachenmassstab.ts), die Händlerin als Figur vor ihrer Drachenscheune; Drachen sind größer als Menschen. Jeder Drache und die Händlerin öffnen das
 * Händler-Fenster; der Ausgang führt zurück auf den Markt.
 */
import { MARKT, aussehenVon } from '@drachen/kern';
import { MENSCH_IN_DRACHENRAEUMEN } from './drachenmassstab.ts';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { HAENDLERHOF } from './daten/haendlerhof.ts';
import { anker, ankerReihe, anzahl, artVon, flaeche, gold, grundSzene, massstabFuer, requisite } from './hilfen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export function aufbauenHaendlerhof(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const haendler = fenster({ art: 'haendler' });

  const plaetze = ankerReihe(v, 'platz');
  s.markt.angebot.slice(0, plaetze.length).forEach((a, i) => {
    const p = plaetze[i]!;
    const d = a.drache;
    objekte.push({
      art: 'drache', id: `angebot-${a.id}`, anker: `platz-${i + 1}`, drachenId: d.id, aussehen: aussehenVon(d, s.woche),
      pose: 'stehend', x: p.x, y: p.y, massstab: massstabFuer(v, d, p), ausrichten: 'mitte', spiegeln: i % 2 === 1,
      schatten: { breite: 0.62, hoehe: 0.1, deckung: 0.5, schlag: { stauchung: 0.16, scher: 55, weich: 4, deckung: 0.3 } },
      hotspot: {
        text: `${artVon(d)}, ${d.geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}, ${a.quelle === 'wildfang' ? 'Wildfang' : 'vom Züchter'} – ${gold(a.preis)}, mit Rieke handeln`,
        aktion: haendler, zeiger: 'sprechen',
      },
    });
  });

  const ha = anker(v, 'haendlerin');
  objekte.push(requisite({
    id: 'haendlerin', anker: 'haendlerin', x: ha.x, y: ha.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.45 },
    hotspot: { text: `Drachenhändlerin Rieke: ${anzahl(s.markt.angebot.length, 'Drache', 'Drachen')} im Angebot – kaufen und verkaufen`, aktion: haendler, zeiger: 'sprechen' },
  }, { typ: 'figur', name: 'Händlerin Rieke', farbe: '#7a3a2a' }, (ha.h ?? MENSCH_IN_DRACHENRAEUMEN) * 0.42, ha.h ?? MENSCH_IN_DRACHENRAEUMEN, 'figuren/haendlerin'));
  flaechen.push({ id: 'scheune', punkte: flaeche(v, 'scheune'), hotspot: { text: 'Scheune der Händlerin – eigene Drachen verkaufen', aktion: haendler, zeiger: 'sprechen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Zurück auf den Markt', aktion: zumRaum('stadt'), zeiger: 'gehen' } });

  const neu = Math.max(1, MARKT.auffrischenAlleWochen - (s.woche - s.markt.aufgefrischt));
  const gruss = s.markt.angebot.length
    ? `Riekes Gehege: ${anzahl(s.markt.angebot.length, 'Drache', 'Drachen')} im Angebot. Klicke auf einen Drachen oder die Händlerin.`
    : `Das Gehege ist leer – neue Tiere bringt Rieke in ${anzahl(neu, 'Woche', 'Wochen')}.`;
  return { ...grundSzene('haendlerhof', v, s, 'Händlerhof · Drachenhändlerin Rieke', gruss), objekte, flaechen, schilder };
}

export const HAENDLERHOF_RAUM: RaumDef = {
  id: 'haendlerhof',
  varianten: [HAENDLERHOF],
  variante: () => HAENDLERHOF,
  aufbauen: aufbauenHaendlerhof,
};
