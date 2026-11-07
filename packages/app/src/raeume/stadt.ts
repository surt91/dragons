/**
 * Stadt mit Markt: der Drachenhändler mit den angebotenen Drachen im Gehege, der Feinmechaniker mit den Geräten im
 * Schaufenster, die Gesindebörse mit wartenden Bewerbern, das Anschlagbrett mit den Plakaten der Wettbewerbe.
 */
import {
  type GeraetId, GERAETE, LIGEN, aussehenVon, kalenderVorschau, personalKandidaten,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { STADT } from './daten/stadt.ts';
import { anker, ankerReihe, artVon, flaeche, gold, grundSzene, requisite } from './hilfen.ts';
import { LABOR_GERAETE } from './labor.ts';
import { FIGUR_FARBEN } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

const GERAET_BILD: Readonly<Record<GeraetId, string>> = {
  ...Object.fromEntries(Object.entries(LABOR_GERAETE).map(([g, d]) => [g, d.bild])),
  schierlampe: 'labor/schierlampe',
} as Record<GeraetId, string>;

export function aufbauenStadt(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const haendler = fenster({ art: 'haendler' });

  // Drachen im Gehege des Händlers
  const gehege = ankerReihe(v, 'gehege');
  s.markt.angebot.slice(0, gehege.length).forEach((a, i) => {
    const g = gehege[i]!;
    const d = a.drache;
    objekte.push({
      art: 'drache', id: `angebot-${a.id}`, anker: `gehege-${i + 1}`, drachenId: d.id, aussehen: aussehenVon(d, s.woche), pose: 'stehend', x: g.x, y: g.y,
      massstab: v.weltmassstab * (g.tiefe ?? 1), ausrichten: 'mitte', spiegeln: i % 2 === 1, schatten: { breite: 0.6, hoehe: 0.12, deckung: 0.45 },
      hotspot: { text: `Im Gehege: ${artVon(d)}, ${d.geschlecht === 'weiblich' ? 'Weibchen' : 'Männchen'}, ${gold(a.preis)} – Händler fragen`, aktion: haendler, zeiger: 'sprechen' },
    });
  });
  const ha = anker(v, 'haendler');
  objekte.push(requisite({
    id: 'haendler', anker: 'haendler', x: ha.x, y: ha.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
    hotspot: { text: `Drachenhändlerin Rieke: ${s.markt.angebot.length} Drachen im Angebot – handeln`, aktion: haendler, zeiger: 'sprechen' },
  }, { typ: 'figur', name: 'Händlerin Rieke', farbe: '#7a3a2a' }, (ha.h ?? 225) * 0.42, ha.h ?? 225, 'figuren/haendlerin'));
  flaechen.push({ id: 'drachenhaendler', punkte: flaeche(v, 'drachenhaendler'), hotspot: { text: 'Stand der Drachenhändlerin – kaufen und verkaufen', aktion: haendler, zeiger: 'sprechen' } });

  // Geräte im Schaufenster des Feinmechanikers (nur, was man noch nicht hat)
  const geraeteFenster = fenster({ art: 'geraetehaendler' });
  const angebot = (Object.keys(GERAETE) as GeraetId[]).filter((g) => !s.geraete.includes(g));
  const schaufenster = ankerReihe(v, 'schaufenster');
  angebot.slice(0, schaufenster.length).forEach((g, i) => {
    const a = schaufenster[i]!;
    const bild = GERAET_BILD[g];
    const hotspot = { text: `Im Schaufenster: ${GERAETE[g].name} für ${gold(GERAETE[g].preis)}`, aktion: geraeteFenster, zeiger: 'ansehen' as const };
    if (gibtBild(bild)) objekte.push({ art: 'bild', id: `schaufenster-${g}`, anker: `schaufenster-${i + 1}`, bild, x: a.x, y: a.y, h: a.h ?? 90, schatten: false, hotspot });
    else objekte.push({ art: 'requisit', id: `schaufenster-${g}`, anker: `schaufenster-${i + 1}`, x: a.x, y: a.y, b: (a.h ?? 90) * 1.1, h: (a.h ?? 90) * 0.8, platzhalter: true, requisit: { typ: 'geraet', name: GERAETE[g].name }, schatten: false, hotspot });
  });
  flaechen.push({ id: 'feinmechaniker', punkte: flaeche(v, 'feinmechaniker'), hotspot: { text: `Feinmechaniker: ${angebot.length} Geräte im Angebot`, aktion: geraeteFenster, zeiger: 'sprechen' } });

  // Bewerber vor der Gesindebörse
  const gesinde = fenster({ art: 'gesinde' });
  const kandidaten = personalKandidaten(s);
  ankerReihe(v, 'bewerber').forEach((a, i) => {
    const p = kandidaten[i];
    if (!p) return;
    objekte.push(requisite({
      id: `bewerber-${p.id}`, anker: `bewerber-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
      hotspot: { text: `${p.name} sucht eine Stelle (${gold(p.gehalt)} je Woche) – Gesindebörse`, aktion: gesinde, zeiger: 'sprechen' },
    }, { typ: 'figur', name: '', farbe: FIGUR_FARBEN[(i + 2) % FIGUR_FARBEN.length]! }, (a.h ?? 210) * 0.42, a.h ?? 210, `figuren/${p.id}`));
  });
  flaechen.push({ id: 'gesindeboerse', punkte: flaeche(v, 'gesindeboerse'), hotspot: { text: `Gesindebörse: ${kandidaten.length} Bewerbungen`, aktion: gesinde, zeiger: 'sprechen' } });

  // Plakate am Anschlagbrett: Veranstaltungen dieser und der nächsten Wochen
  const brett = fenster({ art: 'anschlagbrett' });
  const termine = kalenderVorschau(s, 6);
  ankerReihe(v, 'plakat').forEach((a, i) => {
    const t = termine[i];
    if (!t) return;
    const wann = t.woche === s.woche ? 'diese Woche' : `in ${t.woche - s.woche} Wo.`;
    objekte.push({
      art: 'requisit', id: `plakat-${t.id}`, anker: `plakat-${i + 1}`, x: a.x, y: a.y, b: a.b ?? 104, h: a.h ?? 96, schatten: false,
      requisit: { typ: 'plakat', titel: t.name, zeile: wann, farbe: t.disziplin === 'schau' ? '#7a2c4a' : '#2c4a7a' },
      hotspot: { text: `Plakat: ${t.name} (${LIGEN[t.liga].name}-Liga, ${wann}) – Nennungen`, aktion: brett, zeiger: 'ansehen' },
    });
  });
  flaechen.push({ id: 'anschlagbrett', punkte: flaeche(v, 'anschlagbrett'), hotspot: { text: 'Anschlagbrett: Wettbewerbe und Nennungen', aktion: brett, zeiger: 'benutzen' } });

  flaechen.push({ id: 'weg', punkte: flaeche(v, 'weg'), hotspot: { text: 'Zurück zum Gestüt', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  return {
    ...grundSzene('stadt', v, s, 'Stadt · Markt', 'Der Markt: Händler, Feinmechaniker, Gesindebörse und das Anschlagbrett mit den Wettbewerben.'),
    objekte, flaechen, schilder,
  };
}

export const STADT_RAUM: RaumDef = {
  id: 'stadt',
  varianten: [STADT],
  variante: () => STADT,
  aufbauen: aufbauenStadt,
};
