/**
 * Bruthaus: Nester mit Eiern (Schalenfarbe aus den Genen) und Schlüpflingen, ungebrütete Eier auf der Eierkiste,
 * Feuerbecken und Thermometer (folgen der Temperatur), Schierlampe falls gekauft, Pult mit dem Paarungsbuch. Das
 * Bruthaus ist ein Panorama wie der Stall: Rechts hinter dem niedrigen Zaun liegt die eingerichtete Kinderstube
 * (Fläche `kinderstube`) mit den Jungtieren (Anker `kinderstube-i`) und einem Schild an ihrer Wand (Namen, Warnung,
 * wenn eine Entscheidung fällig ist).
 *
 * Feuer und Thermometer sind gemalt: Flammen in drei Stärken nach dem Temperaturbereich (je Stärke mehrere
 * Einzelbilder, die weich flackern; bei „wenig Bewegung“ ruhig), das Thermometer mit gemaltem Gehäuse und einer
 * gemalten Säule, die bis zur Temperatur sichtbar ist. Schlüpflinge folgen der Raumklasse `brut` (drachenmassstab.ts).
 */
import { BRUT, type BrutModus, eiAussehen, gebaeudeInfo, gebaeudeStufe, halterFuerEi, kinderstubeInfo, unterbringung } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { BRUTHAUS_VARIANTEN } from './daten/bruthaus.ts';
import {
  anker, ankerRechteck, ankerReihe, anzahl, drachenAussehen, flaeche, grundSzene, kurzname, massstabFuer, requisite,
} from './hilfen.ts';
import { drachenPose } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

function bruthausVariante(stufe: number): Variante {
  return BRUTHAUS_VARIANTEN[Math.min(BRUTHAUS_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export type FeuerStufe = 'schwach' | 'mittel' | 'stark';

/** Feuer im Becken je Brutmodus (die schwache Flamme gehört zu keinem Modus mehr, ADR 0037). */
export const FEUER_JE_MODUS: Readonly<Record<BrutModus, FeuerStufe>> = { normal: 'mittel', warm: 'stark' };

/** Skala des gezeichneten Thermometers (nur Anzeige; die Gradzahl kommt aus `BRUT.modi`). */
export const THERMOMETER_SKALA = { min: 26, max: 36 } as const;

/** Anteil der Skala, den das Thermometer im Brutmodus zeigt (unten und oben je 2 °C Rand). */
export function thermometerFuellung(modus: BrutModus): number {
  const { min, max } = THERMOMETER_SKALA;
  return Math.max(0, Math.min(1, (BRUT.modi[modus].temperatur - min + 2) / (max - min + 4)));
}

/**
 * Lage der gezeichneten Flammen je Stärke relativ zum Anker `feuer` (Mitte des Feuerbeckens, Glut): in situ über dem
 * Becken gezeichnet (Arbeitspaket 5, werkzeuge/raeume/insitu_bruthaus.py); dx/dy = Fußpunkt des gemeinsamen Rahmens der
 * Einzelbilder, h = dessen Höhe (Bühnenpixel).
 */
const FEUER_LAGE: Readonly<Record<FeuerStufe, { readonly dx: number; readonly dy: number; readonly h: number }>> = {
  schwach: { dx: 7, dy: 24, h: 87 },
  mittel: { dx: 3, dy: 51, h: 210 },
  stark: { dx: -4, dy: 72, h: 327 },
};

/** Einzelbilder einer Feuerstärke: `bruthaus/flammen-<stufe>`, `-2`, `-3` … (soweit gemalt). */
function feuerBilder(stufe: FeuerStufe): string[] {
  const bilder = [`bruthaus/flammen-${stufe}`];
  for (let i = 2; gibtBild(`bruthaus/flammen-${stufe}-${i}`); i++) bilder.push(`bruthaus/flammen-${stufe}-${i}`);
  return bilder;
}

/**
 * Säule des gemalten Thermometers in Bildanteilen (senkrecht): Röhrenkappe (voll) und Röhrenfuß (leer), gemessen an
 * `bruthaus/thermometer-voll` gegen `-leer` (in situ an der Wand gezeichnet, Arbeitspaket 5).
 */
export const THERMOMETER_SAEULE = { v0: 0.154, v1: 0.852 } as const;

const wochen = (n: number): string => (n <= 0 ? 'am Wochenende' : `in ${anzahl(n, 'Woche', 'Wochen')}`);

/** Kurzbeschreibung eines Eis für Statuszeile und Hotspot-Liste. */
function eiText(stand: RaumKontext['stand'], eiId: string): string {
  const e = stand.eier[eiId];
  if (!e) return 'Ei';
  const eltern = `${stand.drachen[e.mutter]?.rufname ?? '?'} × ${stand.drachen[e.vater]?.rufname ?? '?'}`;
  if (e.zustand === 'nest') return `Ei von ${eltern} im Nest, schlüpft ${wochen((e.schlupfWoche ?? stand.woche) - stand.woche)}`;
  return `Ungebrütetes Ei von ${eltern}, geht ${wochen(e.gelegt + BRUT.lagerWochen - stand.woche - 1)} an ${halterFuerEi(stand, eiId).name}`;
}

function aufbauenBruthaus(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const u = unterbringung(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  const nestAnker = ankerReihe(v, 'nest');
  // Nester für ihren Platz gezeichnet (in situ je Stufe, Arbeitspaket 5); Rückfall auf das gemeinsame Nest-Sprite
  const nestBild = (teil: 'hinten' | 'vorn'): string => {
    const eigen = `bruthaus/nest-${v.id.slice(-1)}-${teil}`;
    return gibtBild(eigen) ? eigen : `requisiten/nest-${teil}`;
  };
  u.nester.forEach((belegt, i) => {
    const a = nestAnker[i];
    if (!a) return;
    const b = a.b ?? 200, h = a.h ?? 70;
    objekte.push(requisite({ id: `nest-${i + 1}-hinten`, anker: `nest-${i + 1}`, x: a.x, y: a.y, z: a.y - 40, schatten: false }, { typ: 'nest', teil: 'hinten' }, b, h, nestBild('hinten')));
    objekte.push(requisite({ id: `nest-${i + 1}-vorn`, anker: `nest-${i + 1}`, x: a.x, y: a.y, z: a.y + 2, schatten: false }, { typ: 'nest', teil: 'vorn' }, b, h, nestBild('vorn')));
    const mulde = a.y - h * 0.32;
    // Schlüpflinge liegen oben auf der Einstreu, damit der vordere Nestrand sie nicht verdeckt
    const einstreu = a.y - h * 0.46;
    if (!belegt) {
      flaechen.push({
        id: `nest-${i + 1}`, punkte: ankerRechteck(a, b, h),
        hotspot: u.gelagerteEier.length > 0
          ? { text: 'Leeres Nest – Ei aus der Eierkiste', aktion: fenster({ art: 'eierkiste' }), zeiger: 'benutzen' }
          : { text: 'Leeres Nest – zum Paarungsbuch', aktion: fenster({ art: 'paarung' }), zeiger: 'ansehen' },
      });
    } else if (belegt.art === 'ei') {
      const ei = s.eier[belegt.id];
      if (!ei) return;
      objekte.push({
        art: 'ei', id: `ei-${ei.id}`, anker: `nest-${i + 1}`, eiId: ei.id, ei: eiAussehen(ei), x: a.x, y: mulde, z: a.y, massstab: v.weltmassstab * (a.tiefe ?? 1),
        schatten: false, hotspot: { text: `${eiText(s, ei.id)} – ansehen`, aktion: fenster({ art: 'ei', eiId: ei.id }), zeiger: 'ansehen' },
      });
    } else {
      const d = s.drachen[belegt.id];
      if (!d) return;
      const pose = drachenPose(d, s.woche, false, 'nest');
      objekte.push({
        art: 'drache', id: `drache-${d.id}`, anker: `nest-${i + 1}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose, x: a.x, y: einstreu, z: a.y,
        massstab: massstabFuer(v, d, a), ausrichten: 'mitte', schatten: false,
        hotspot: d.benannt
          ? { text: `Schlüpfling ${d.rufname} – ansehen`, aktion: zumRaum('box', d.id), zeiger: 'ansehen' }
          : { text: `${kurzname(d)} – Namen geben`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' },
      });
      schilder.push({
        id: `schild-${d.id}`, x: a.x, y: a.y + 22, text: d.benannt ? d.rufname : 'Namen geben', art: d.benannt ? 'messing' : 'leer',
        hotspot: d.benannt
          ? { text: `${d.rufname} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' }
          : { text: `${kurzname(d)} – Namen geben`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' },
      });
    }
  });

  // Ungebrütete Eier auf der Eierkiste
  const lager = ankerReihe(v, 'lager');
  u.gelagerteEier.forEach((id, i) => {
    const ei = s.eier[id];
    const a = lager[i % Math.max(1, lager.length)];
    if (!ei || !a) return;
    objekte.push({
      art: 'ei', id: `ei-${id}`, anker: `lager-${(i % Math.max(1, lager.length)) + 1}`, eiId: id, ei: eiAussehen(ei), x: a.x + Math.floor(i / lager.length) * 24, y: a.y, massstab: v.weltmassstab * (a.tiefe ?? 1),
      schatten: { breite: 0.8, hoehe: 0.2, deckung: 0.4 },
      hotspot: { text: `${eiText(s, id)} – ausbrüten oder abgeben`, aktion: fenster({ art: 'ei', eiId: id }), zeiger: 'ansehen' },
    });
  });
  flaechen.push({
    id: 'eierkiste', punkte: flaeche(v, 'eierkiste'),
    hotspot: { text: `Eierkiste: ${anzahl(u.gelagerteEier.length, 'ungebrütetes Ei', 'ungebrütete Eier')}`, aktion: fenster({ art: 'eierkiste' }), zeiger: 'ansehen' },
  });

  // Feuer und Thermometer folgen dem eingestellten Brutmodus
  const modus = BRUT.modi[s.bruthaus.modus];
  const t = modus.temperatur;
  const staerke = (t - THERMOMETER_SKALA.min) / (THERMOMETER_SKALA.max - THERMOMETER_SKALA.min);
  const temperaturHotspot = { text: `Thermometer: ${modus.kurz} – Bruttemperatur einstellen`, aktion: fenster({ art: 'temperatur' }), zeiger: 'benutzen' as const };
  const feuerHotspot = { ...temperaturHotspot, text: `Feuerbecken: ${modus.kurz} – Bruttemperatur einstellen` };
  const feuer = anker(v, 'feuer');
  const stufe = FEUER_JE_MODUS[s.bruthaus.modus];
  const [flammen, ...flackern] = feuerBilder(stufe);
  if (gibtBild(flammen!)) {
    objekte.push({
      art: 'bild', id: 'feuer', anker: 'feuer', bild: flammen!, x: feuer.x + FEUER_LAGE[stufe].dx, y: feuer.y + FEUER_LAGE[stufe].dy,
      h: FEUER_LAGE[stufe].h,
      ...(flackern.length ? { flackern } : {}), schatten: false, hotspot: feuerHotspot,
    });
  } else {
    objekte.push({ art: 'requisit', id: 'feuer', anker: 'feuer', x: feuer.x, y: feuer.y, b: feuer.b ?? 210, h: feuer.h ?? 240, requisit: { typ: 'feuer', staerke }, schatten: false, platzhalter: true, hotspot: feuerHotspot });
  }
  const th = anker(v, 'thermometer');
  const fuellung = thermometerFuellung(s.bruthaus.modus);
  if (gibtBild('bruthaus/thermometer-leer') && gibtBild('bruthaus/thermometer-voll')) {
    objekte.push({
      art: 'bild', id: 'thermometer', anker: 'thermometer', bild: 'bruthaus/thermometer-leer', x: th.x, y: th.y, h: th.h ?? 296,
      fuellung: { bild: 'bruthaus/thermometer-voll', anteil: fuellung, ...THERMOMETER_SAEULE },
      schatten: { breite: 0.9, hoehe: 0.05, deckung: 0.2 }, hotspot: temperaturHotspot,
    });
  } else {
    objekte.push({
      art: 'requisit', id: 'thermometer', anker: 'thermometer', x: th.x, y: th.y, b: th.b ?? 60, h: th.h ?? 296, schatten: false, platzhalter: true,
      requisit: { typ: 'thermometer', temperatur: t, ...THERMOMETER_SKALA }, hotspot: temperaturHotspot,
    });
  }
  flaechen.push({ id: 'feuerbecken', punkte: flaeche(v, 'feuerbecken'), hotspot: feuerHotspot });

  // Schierlampe auf dem Wandbord
  const sl = anker(v, 'schierlampe');
  if (s.geraete.includes('schierlampe')) {
    objekte.push({
      art: 'bild', id: 'schierlampe', anker: 'schierlampe', bild: gibtBild('bruthaus/schierlampe') ? 'bruthaus/schierlampe' : 'labor/schierlampe',
      x: sl.x, y: sl.y, h: sl.h ?? 175,
      schatten: { breite: 1.05, hoehe: 0.16, deckung: 0.55, schlag: { richtung: 'vorn', stauchung: 0.16, scher: 62, weich: 2.5, deckung: 0.55 } },
      hotspot: { text: 'Schierlampe – Eier ansehen', aktion: fenster({ art: 'geraet', geraet: 'schierlampe' }), zeiger: 'benutzen' },
    });
  } else {
    objekte.push({ art: 'requisit', id: 'schierlampe-frei', anker: 'schierlampe', x: sl.x, y: sl.y, b: 110, h: 26, requisit: { typ: 'staubumriss' }, schatten: false });
    flaechen.push({
      id: 'schierlampe-frei', punkte: ankerRechteck(sl, 150, sl.h ?? 175),
      hotspot: { text: `Freies Bord – Schierlampe kaufen`, aktion: fenster({ art: 'geraet', geraet: 'schierlampe' }), zeiger: 'benutzen' },
    });
  }

  // Kinderstube: eigener Bereich rechts im Panorama; die Jungtiere wachsen dort auf (ohne Box bis zum Erwachsenwerden)
  const ks = kinderstubeInfo(s);
  const ka = anker(v, 'kinderstube');
  const faellig = ks.tiere.filter((t) => t.entscheidungFaellig).length;
  const ksPlaetze = ankerReihe(v, 'kinderstube');
  u.kinderstube.forEach((id, i) => {
    const a = ksPlaetze[i];
    const d = id ? s.drachen[id] : undefined;
    const t = id ? ks.tiere.find((x) => x.drachenId === id) : undefined;
    if (!a || !d) return;
    const pose = drachenPose(d, s.woche, false, 'nest');
    objekte.push({
      art: 'drache', id: `drache-${d.id}`, anker: `kinderstube-${i + 1}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose, x: a.x, y: a.y,
      massstab: massstabFuer(v, d, a), ausrichten: 'mitte', schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.35 },
      hotspot: {
        text: `${kurzname(d)} in der Kinderstube – ${t?.entscheidungFaellig ? 'Entscheidung fällig' : 'ansehen'}`,
        aktion: fenster({ art: 'kinderstube', drachenId: d.id }), zeiger: 'ansehen',
      },
    });
  });
  const bewohner = ks.tiere.map((t) => kurzname(s.drachen[t.drachenId]!)).join(', ');
  const ksHotspot = {
    text: `Kinderstube: ${ks.tiere.length} von ${anzahl(ks.plaetze, 'Platz', 'Plätzen')} belegt – ${faellig ? 'Entscheidung fällig' : 'ansehen'}`,
    aktion: fenster({ art: 'kinderstube' }), zeiger: 'ansehen' as const,
  };
  flaechen.push({ id: 'kinderstube', punkte: flaeche(v, 'kinderstube'), hotspot: ksHotspot });
  schilder.push({
    id: 'kinderstube', x: ka.x, y: ka.y, text: 'Kinderstube', klein: ks.tiere.length ? `${bewohner}${faellig ? ' · erwachsen!' : ''}` : `${ks.plaetze - ks.frei} von ${ks.plaetze} belegt`,
    art: faellig ? 'warnung' : 'holz', hotspot: ksHotspot,
  });

  flaechen.push({ id: 'paarungsbuch', punkte: flaeche(v, 'paarungsbuch'), hotspot: { text: 'Paarungsbuch – Verpaarung planen', aktion: fenster({ art: 'paarung' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'bruthaus');
  return {
    ...grundSzene('bruthaus', v, s, `${info.stufenName} · ${t} °C`),
    objekte, flaechen, schilder,
  };
}

export const BRUTHAUS_RAUM: RaumDef = {
  id: 'bruthaus',
  name: 'Bruthaus',
  zurueck: () => 'hof',
  leistenEintrag: 'bruthaus',
  varianten: BRUTHAUS_VARIANTEN,
  variante: (k) => bruthausVariante(gebaeudeStufe(k.stand, 'bruthaus')),
  aufbauen: aufbauenBruthaus,
};
