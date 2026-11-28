/**
 * Stadt mit Markt: die Drachenhändlerin mit ihrem Gehege (die angebotenen Drachen stehen im Händlerhof, auf der
 * Übersicht bleibt das Gehege leer), der Feinmechaniker mit den Geräten im Schaufenster, die Gesindebörse mit
 * wartenden Bewerbern, das Anschlagbrett mit gemalten Aushängen der Festtage, das Verbandshaus (Deckkatalog,
 * Farbschläge, Standardtafel, Register des Zuchtbuchs) und ganz rechts der Krämer Kaspar mit Abenteuerausrüstung.
 */
import { DISZIPLINEN, DISZIPLIN_NAMEN, type Disziplin, type GeraetId, type Veranstaltung, GERAETE, LIGEN, festtagVorschau, personalKandidaten } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { STADT } from './daten/stadt.ts';
import { FIGUR_FARBEN, anker, ankerReihe, anzahl, flaeche, grundSzene, requisite } from './hilfen.ts';
import { LABOR_GERAETE } from './labor.ts';
import type { Beschriftung, Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

const GERAET_BILD = {
  messstand: LABOR_GERAETE.messstand.bild,
  pigmentprisma: LABOR_GERAETE.pigmentprisma.bild,
  blutprobenkasten: LABOR_GERAETE.blutprobenkasten.bild,
  erbfolgeAbakus: LABOR_GERAETE.erbfolgeAbakus.bild,
  knochenleuchte: LABOR_GERAETE.knochenleuchte.bild,
  musterlinse: LABOR_GERAETE.musterlinse.bild,
  skelettspiegel: LABOR_GERAETE.skelettspiegel.bild,
  elementarResonator: LABOR_GERAETE.elementarResonator.bild,
  gemuetspendel: LABOR_GERAETE.gemuetspendel.bild,
  schierlampe: 'labor/schierlampe',
} as const satisfies Record<GeraetId, string>;

/**
 * Gemalte Aushänge je Disziplin (in situ am Anschlagbrett gezeichnet, werkzeuge/raeume/insitu_bruthaus.py
 * `stadt-aushang-*`) und ihre leere Schreibfläche (Bildanteile u0, v0, u1, v1): Bild oben, Siegel unten, dazwischen leer.
 */
export const AUSHANG = {
  schau: { bild: 'stadt/aushang-schau', flaeche: [0.12, 0.38, 0.88, 0.76] },
  rennen: { bild: 'stadt/aushang-rennen', flaeche: [0.11, 0.38, 0.89, 0.79] },
  zielschiessen: { bild: 'stadt/aushang-zielschiessen', flaeche: [0.11, 0.39, 0.89, 0.78] },
  kampf: { bild: 'stadt/aushang-kampf', flaeche: [0.11, 0.41, 0.89, 0.8] },
} as const satisfies Readonly<Record<Disziplin, { bild: string; flaeche: Beschriftung['flaeche'] }>>;

/** Leicht schräg angepinnt: Drehung je Platz in Grad. */
const DREHUNG = [-2.5, 1.8, -1.2, 2.6] as const;

/** Holzschnitt-Druck auf dem Aushang: Disziplin groß, Liga, Termin. */
function aushangText(t: Veranstaltung, wann: string, flaeche: Beschriftung['flaeche'], drehung: number): Beschriftung {
  return {
    flaeche, schrift: 'druck', drehung,
    zeilen: [{ text: DISZIPLIN_NAMEN[t.disziplin], gross: true }, { text: `${LIGEN[t.liga].name}-Liga` }, { text: wann }],
  };
}

export function aufbauenStadt(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const hof = zumRaum('haendlerhof');
  const angebot = s.markt.angebot.length;
  const imGehege = angebot ? `${anzahl(angebot, 'Drache', 'Drachen')} im Gehege` : 'das Gehege ist leer';

  // Drachenhändlerin: Gehege und Händlerin führen in den Händlerhof (Nahansicht mit den angebotenen Drachen)
  const ha = anker(v, 'haendler');
  objekte.push(requisite({
    id: 'haendler', anker: 'haendler', x: ha.x, y: ha.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
    hotspot: { text: `Drachenhändlerin Rieke: ${imGehege} – zum Händlerhof`, aktion: hof, zeiger: 'sprechen' },
  }, { typ: 'figur', name: 'Händlerin Rieke', farbe: '#7a3a2a' }, (ha.h ?? 225) * 0.42, ha.h ?? 225, 'figuren/haendlerin'));
  flaechen.push({ id: 'drachenhaendler', punkte: flaeche(v, 'drachenhaendler'), hotspot: { text: `Stall der Drachenhändlerin: ${imGehege} – zum Händlerhof`, aktion: hof, zeiger: 'gehen' } });
  flaechen.push({ id: 'gehege', punkte: flaeche(v, 'gehege'), hotspot: { text: `Gehege der Händlerin: ${imGehege} – ansehen`, aktion: hof, zeiger: 'gehen' } });

  // Geräte im Schaufenster des Feinmechanikers (nur, was man noch nicht hat)
  const geraeteFenster = fenster({ art: 'geraetehaendler' });
  const geraete = (Object.keys(GERAETE) as GeraetId[]).filter((g) => !s.geraete.includes(g));
  const schaufenster = ankerReihe(v, 'schaufenster');
  geraete.slice(0, schaufenster.length).forEach((g, i) => {
    const a = schaufenster[i]!;
    const bild = GERAET_BILD[g];
    const hotspot = { text: `Schaufenster: ${GERAETE[g].name} – ansehen`, aktion: geraeteFenster, zeiger: 'ansehen' as const };
    if (gibtBild(bild)) objekte.push({ art: 'bild', id: `schaufenster-${g}`, anker: `schaufenster-${i + 1}`, bild, x: a.x, y: a.y, h: a.h ?? 90, schatten: false, hotspot });
    else objekte.push({ art: 'requisit', id: `schaufenster-${g}`, anker: `schaufenster-${i + 1}`, x: a.x, y: a.y, b: (a.h ?? 90) * 1.1, h: (a.h ?? 90) * 0.8, platzhalter: true, requisit: { typ: 'geraet', name: GERAETE[g].name }, schatten: false, hotspot });
  });
  flaechen.push({ id: 'feinmechaniker', punkte: flaeche(v, 'feinmechaniker'), hotspot: { text: 'Feinmechaniker – Geräte kaufen', aktion: geraeteFenster, zeiger: 'sprechen' } });

  // Bewerber vor der Gesindebörse
  const gesinde = fenster({ art: 'gesinde' });
  const kandidaten = personalKandidaten(s);
  ankerReihe(v, 'bewerber').forEach((a, i) => {
    const p = kandidaten[i];
    if (!p) return;
    objekte.push(requisite({
      id: `bewerber-${p.id}`, anker: `bewerber-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
      hotspot: { text: `${p.name} sucht Arbeit – Gesindebörse`, aktion: gesinde, zeiger: 'sprechen' },
    }, { typ: 'figur', name: '', farbe: FIGUR_FARBEN[(i + 2) % FIGUR_FARBEN.length]! }, (a.h ?? 210) * 0.42, a.h ?? 210, `figuren/${p.id}`));
  });
  flaechen.push({ id: 'gesindeboerse', punkte: flaeche(v, 'gesindeboerse'), hotspot: { text: `Gesindebörse: ${anzahl(kandidaten.length, 'Bewerbung', 'Bewerbungen')} – ansehen`, aktion: gesinde, zeiger: 'sprechen' } });

  // Gemalte Aushänge am Anschlagbrett, leicht schräg: je Festtag einer je Disziplin (Dorfschau, -rennen, -schießen, -kampf),
  // erst der nächste Festtag; die Plätze des Bretts (Anker `plakat-*`, vier) füllt meist schon er, den Rest der übernächste
  const brett = fenster({ art: 'anschlagbrett' });
  const [naechster, danach] = festtagVorschau(s, 2);
  // Je Liga und Disziplin ein Aushang (an Artklassen-Festtagen steht die Schau für alle Artklassen).
  const termine = [naechster!, danach!].flatMap((f) => f.veranstaltungen
    .filter((x) => x.liga === 'dorf' || s.gestuet.ruf >= x.rufMindestens)
    .filter((x, i, alle) => alle.findIndex((y) => y.liga === x.liga && y.disziplin === x.disziplin) === i)
    .map((x) => (x.disziplin === 'schau' && f.klasse === 'art' ? { ...x, name: `${f.name}: ${LIGEN[x.liga].schau} (Artklassen)` } : x))
    .slice(0, DISZIPLINEN.length));
  ankerReihe(v, 'plakat').forEach((a, i) => {
    const t = termine[i];
    if (!t) return;
    const wann = t.woche === s.woche ? 'diese Woche' : `in ${anzahl(t.woche - s.woche, 'Woche', 'Wochen')}`;
    const hotspot = { text: `Aushang: ${t.name}, ${wann} – Anschlagbrett`, aktion: brett, zeiger: 'ansehen' as const };
    const aushang = AUSHANG[t.disziplin];
    objekte.push({
      art: 'bild', id: `plakat-${t.id}`, anker: `plakat-${i + 1}`, bild: aushang.bild, x: a.x, y: a.y, h: a.h ?? 96,
      beschriftung: aushangText(t, wann, aushang.flaeche, DREHUNG[i % DREHUNG.length]!), schatten: { breite: 0.7, hoehe: 0.06, deckung: 0.25 }, hotspot,
    });
  });
  flaechen.push({
    id: 'anschlagbrett', punkte: flaeche(v, 'anschlagbrett'),
    hotspot: { text: `Anschlagbrett: ${naechster!.name}${naechster!.woche === s.woche ? ' diese Woche' : ''} – anmelden`, aktion: brett, zeiger: 'benutzen' },
  });
  flaechen.push({
    id: 'verbandshaus', punkte: flaeche(v, 'verbandshaus'),
    hotspot: { text: 'Verbandshaus – eintreten', aktion: fenster({ art: 'verbandshaus' }), zeiger: 'gehen' },
  });

  const kraemerFenster = fenster({ art: 'kraemer' });
  const kr = anker(v, 'kraemer');
  objekte.push(requisite({
    id: 'kraemer', anker: 'kraemer', x: kr.x, y: kr.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.4 },
    hotspot: { text: 'Krämer Kaspar – Ausrüstung kaufen', aktion: kraemerFenster, zeiger: 'sprechen' },
  }, { typ: 'figur', name: 'Krämer Kaspar', farbe: '#6b5632' }, (kr.h ?? 176) * 0.44, kr.h ?? 176, 'figuren/kraemer'));
  flaechen.push({
    id: 'kraemer', punkte: flaeche(v, 'kraemer'),
    hotspot: { text: 'Krämerladen – Ausrüstung kaufen', aktion: kraemerFenster, zeiger: 'sprechen' },
  });

  flaechen.push({ id: 'weg', punkte: flaeche(v, 'weg'), hotspot: { text: 'Zurück zum Gestüt', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  return {
    ...grundSzene('stadt', v, s, 'Stadt · Markt', 'Klicke auf einen Stand oder das Anschlagbrett.'),
    objekte, flaechen, schilder,
  };
}

export const STADT_RAUM: RaumDef = {
  id: 'stadt',
  name: 'Stadt',
  zurueck: () => 'hof',
  leistenEintrag: 'stadt',
  varianten: [STADT],
  variante: () => STADT,
  aufbauen: aufbauenStadt,
};
