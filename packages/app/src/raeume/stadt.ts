/**
 * Stadt mit Markt: die Drachenhändlerin mit ihrem Gehege (die angebotenen Drachen stehen im Händlerhof, auf der
 * Übersicht bleibt das Gehege leer), der Feinmechaniker mit den Geräten im Schaufenster, die Gesindebörse mit
 * wartenden Bewerbern, das Anschlagbrett mit gemalten Aushängen der Festtage, das Verbandshaus (Deckkatalog,
 * Farbschläge, Standardtafel, Register des Zuchtbuchs).
 */
import { DISZIPLIN_NAMEN, type Disziplin, type GeraetId, type Veranstaltung, GERAETE, LIGEN, festtagVorschau, personalKandidaten } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { STADT } from './daten/stadt.ts';
import { anker, ankerReihe, anzahl, flaeche, grundSzene, requisite } from './hilfen.ts';
import { LABOR_GERAETE } from './labor.ts';
import { FIGUR_FARBEN } from './stall.ts';
import type { Beschriftung, Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

const GERAET_BILD: Readonly<Record<GeraetId, string>> = {
  ...Object.fromEntries(Object.entries(LABOR_GERAETE).map(([g, d]) => [g, d.bild])),
  schierlampe: 'labor/schierlampe',
} as Record<GeraetId, string>;

/**
 * Gemalte Aushänge je Disziplin und ihre leere Schreibfläche (Bildanteile u0, v0, u1, v1); `null`: noch kein gemalter
 * Aushang, es hängt ein gezeichnetes Plakat als Platzhalter (design/beobachtungen/raeume-und-bilder.md). `farbe`: Kopfleiste des Platzhalters.
 */
export const AUSHANG = {
  // in situ am Anschlagbrett gezeichnet (Arbeitspaket 5): Bild oben, Siegel unten, dazwischen leer
  schau: { gemalt: { bild: 'stadt/aushang-schau', flaeche: [0.12, 0.38, 0.88, 0.76] }, farbe: '#7a2c4a' },
  rennen: { gemalt: { bild: 'stadt/aushang-rennen', flaeche: [0.11, 0.38, 0.89, 0.79] }, farbe: '#2c4a7a' },
  zielschiessen: { gemalt: null, farbe: '#4a5a24' },
} as const satisfies Readonly<Record<Disziplin, { gemalt: { bild: string; flaeche: Beschriftung['flaeche'] } | null; farbe: string }>>;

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

  // Gemalte Aushänge am Anschlagbrett: der nächste Festtag (Dorfschau, Dorfrennen) und der übernächste, leicht schräg
  const brett = fenster({ art: 'anschlagbrett' });
  const [naechster, danach] = festtagVorschau(s, 2);
  // Je Liga und Disziplin ein Aushang (an Artklassen-Festtagen steht die Schau für alle Artklassen).
  const termine = [naechster!, danach!].flatMap((f) => f.veranstaltungen
    .filter((x) => x.liga === 'dorf' || s.gestuet.ruf >= x.rufMindestens)
    .filter((x, i, alle) => alle.findIndex((y) => y.liga === x.liga && y.disziplin === x.disziplin) === i)
    .map((x) => (x.disziplin === 'schau' && f.klasse === 'art' ? { ...x, name: `${f.name}: ${LIGEN[x.liga].schau} (Artklassen)` } : x))
    .slice(0, 2));
  ankerReihe(v, 'plakat').forEach((a, i) => {
    const t = termine[i];
    if (!t) return;
    const wann = t.woche === s.woche ? 'diese Woche' : `in ${anzahl(t.woche - s.woche, 'Woche', 'Wochen')}`;
    const hotspot = { text: `Aushang: ${t.name}, ${wann} – Anschlagbrett`, aktion: brett, zeiger: 'ansehen' as const };
    const aushang = AUSHANG[t.disziplin];
    const bild = aushang.gemalt;
    if (bild && gibtBild(bild.bild)) {
      objekte.push({
        art: 'bild', id: `plakat-${t.id}`, anker: `plakat-${i + 1}`, bild: bild.bild, x: a.x, y: a.y, h: a.h ?? 96,
        beschriftung: aushangText(t, wann, bild.flaeche, DREHUNG[i % DREHUNG.length]!), schatten: { breite: 0.7, hoehe: 0.06, deckung: 0.25 }, hotspot,
      });
    } else {
      objekte.push({
        art: 'requisit', id: `plakat-${t.id}`, anker: `plakat-${i + 1}`, x: a.x, y: a.y, b: a.b ?? 104, h: a.h ?? 96, schatten: false, platzhalter: true,
        requisit: { typ: 'plakat', titel: t.name, zeile: wann, farbe: aushang.farbe }, hotspot,
      });
    }
  });
  flaechen.push({
    id: 'anschlagbrett', punkte: flaeche(v, 'anschlagbrett'),
    hotspot: { text: `Anschlagbrett: ${naechster!.name}${naechster!.woche === s.woche ? ' diese Woche' : ''} – nennen`, aktion: brett, zeiger: 'benutzen' },
  });
  flaechen.push({
    id: 'verbandshaus', punkte: flaeche(v, 'verbandshaus'),
    hotspot: { text: 'Verbandshaus – eintreten', aktion: fenster({ art: 'verbandshaus' }), zeiger: 'gehen' },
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
