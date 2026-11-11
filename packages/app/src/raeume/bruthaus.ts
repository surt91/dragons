/**
 * Bruthaus: Nester mit Eiern (Schalenfarbe aus den Genen) und Schlüpflingen, ungebrütete Eier auf der Eierkiste,
 * Feuerbecken und Thermometer (folgen der Temperatur), Schierlampe falls gekauft, Pult mit dem Paarungsbuch, die
 * Kinderstube: bis sie gemalt ist, ein Schild an der Wand und die Jungtiere, die dort aufwachsen, an der Wand dahinter
 * (Anker `kinderstube-i`, etwas weiter hinten als die Nester).
 *
 * Feuer und Thermometer sind gemalt: Flammen in drei Stärken nach dem Temperaturbereich (je Stärke mehrere
 * Einzelbilder, die weich flackern; bei „wenig Bewegung“ ruhig), das Thermometer mit gemaltem Gehäuse und einer
 * gemalten Säule, die bis zur Temperatur sichtbar ist. Schlüpflinge folgen der Raumklasse `brut` (drachenmassstab.ts).
 */
import { BRUT, GERAETE, eiAussehen, gebaeudeInfo, gebaeudeStufe, kinderstubeInfo, unterbringung } from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { BRUTHAUS_VARIANTEN } from './daten/bruthaus.ts';
import {
  anker, ankerRechteck, ankerReihe, anzahl, drachenAussehen, flaeche, gold, grundSzene, kurzname, massstabFuer, requisite,
} from './hilfen.ts';
import { posenText } from './posen.ts';
import { drachenPose } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

export function bruthausVariante(stufe: number): Variante {
  return BRUTHAUS_VARIANTEN[Math.min(BRUTHAUS_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export type FeuerStufe = 'schwach' | 'mittel' | 'stark';

/** Feuerstärke nach dem Temperaturbereich: unteres, mittleres und oberes Drittel der einstellbaren Temperatur. */
export function feuerStufe(temperatur: number): FeuerStufe {
  const a = (temperatur - BRUT.temperaturMin) / (BRUT.temperaturMax - BRUT.temperaturMin);
  return a < 1 / 3 ? 'schwach' : a < 2 / 3 ? 'mittel' : 'stark';
}

/** Höhe der Flammen je Stärke (Anteil der Ankerhöhe `feuer.h`). */
const FEUER_HOEHE: Readonly<Record<FeuerStufe, number>> = { schwach: 0.42, mittel: 0.7, stark: 1 };

/** Einzelbilder einer Feuerstärke: `bruthaus/flammen-<stufe>`, `-2`, `-3` … (soweit gemalt). */
export function feuerBilder(stufe: FeuerStufe): string[] {
  const bilder = [`bruthaus/flammen-${stufe}`];
  for (let i = 2; gibtBild(`bruthaus/flammen-${stufe}-${i}`); i++) bilder.push(`bruthaus/flammen-${stufe}-${i}`);
  return bilder;
}

/**
 * Säule des gemalten Thermometers in Bildanteilen (senkrecht): Röhrenkappe (voll) und Röhrenfuß (leer), gemessen an
 * `bruthaus/thermometer-voll` gegen `-leer` (werkzeuge/raeume/aufbereiten.py).
 */
export const THERMOMETER_SAEULE = { v0: 0.208, v1: 0.773 } as const;

const wochen = (n: number): string => (n <= 0 ? 'am Wochenende' : `in ${anzahl(n, 'Woche', 'Wochen')}`);

/** Kurzbeschreibung eines Eis für Statuszeile und Hotspot-Liste. */
export function eiText(stand: RaumKontext['stand'], eiId: string): string {
  const e = stand.eier[eiId];
  if (!e) return 'Ei';
  const eltern = `${stand.drachen[e.mutter]?.rufname ?? '?'} × ${stand.drachen[e.vater]?.rufname ?? '?'}`;
  if (e.zustand === 'nest') return `Ei von ${eltern} im Nest, schlüpft ${wochen((e.schlupfWoche ?? stand.woche) - stand.woche)}`;
  return `Ungebrütetes Ei von ${eltern}, geht ${wochen(e.gelegt + BRUT.lagerWochen - stand.woche - 1)} an einen Halter`;
}

export function aufbauenBruthaus(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const u = unterbringung(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];

  const nestAnker = ankerReihe(v, 'nest');
  u.nester.forEach((belegt, i) => {
    const a = nestAnker[i];
    if (!a) return;
    const b = a.b ?? 200, h = a.h ?? 70;
    objekte.push(requisite({ id: `nest-${i + 1}-hinten`, anker: `nest-${i + 1}`, x: a.x, y: a.y, z: a.y - 40, schatten: false }, { typ: 'nest', teil: 'hinten' }, b, h, 'requisiten/nest-hinten'));
    objekte.push(requisite({ id: `nest-${i + 1}-vorn`, anker: `nest-${i + 1}`, x: a.x, y: a.y, z: a.y + 2, schatten: false }, { typ: 'nest', teil: 'vorn' }, b, h, 'requisiten/nest-vorn'));
    const mulde = a.y - h * 0.32;
    // Schlüpflinge liegen oben auf der Einstreu, damit der vordere Nestrand sie nicht verdeckt
    const einstreu = a.y - h * 0.46;
    if (!belegt) {
      flaechen.push({
        id: `nest-${i + 1}`, punkte: ankerRechteck(a, b, h),
        hotspot: u.gelagerteEier.length > 0
          ? { text: 'Leeres Nest – ein Ei aus der Eierkiste ausbrüten', aktion: fenster({ art: 'eierkiste' }), zeiger: 'benutzen' }
          : { text: 'Leeres Nest – neue Eier gibt es über das Paarungsbuch', aktion: fenster({ art: 'paarung' }), zeiger: 'ansehen' },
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
          ? { text: `Schlüpfling ${d.rufname} ${posenText(pose)} – ansehen`, aktion: zumRaum('box', d.id), zeiger: 'ansehen' }
          : { text: `${kurzname(d)} ${posenText(pose)} – Namen geben`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' },
      });
      schilder.push({
        id: `schild-${d.id}`, x: a.x, y: a.y + 22, text: d.benannt ? d.rufname : 'Namen geben', art: d.benannt ? 'messing' : 'leer',
        hotspot: d.benannt
          ? { text: `${d.rufname} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' }
          : { text: `${kurzname(d)} braucht einen Namen`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' },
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

  // Feuer und Thermometer folgen der eingestellten Temperatur
  const t = s.bruthaus.temperatur;
  const staerke = (t - BRUT.temperaturMin) / (BRUT.temperaturMax - BRUT.temperaturMin);
  const temperaturHotspot = { text: `Thermometer: ${t} °C – Bruttemperatur einstellen`, aktion: fenster({ art: 'temperatur' }), zeiger: 'benutzen' as const };
  const feuerHotspot = { ...temperaturHotspot, text: `Feuerbecken bei ${t} °C – Bruttemperatur einstellen` };
  const feuer = anker(v, 'feuer');
  const stufe = feuerStufe(t);
  const [flammen, ...flackern] = feuerBilder(stufe);
  if (gibtBild(flammen!)) {
    objekte.push({
      art: 'bild', id: 'feuer', anker: 'feuer', bild: flammen!, x: feuer.x, y: feuer.y, h: Math.round((feuer.h ?? 240) * FEUER_HOEHE[stufe]),
      ...(flackern.length ? { flackern } : {}), schatten: false, hotspot: feuerHotspot,
    });
  } else {
    objekte.push({ art: 'requisit', id: 'feuer', anker: 'feuer', x: feuer.x, y: feuer.y, b: feuer.b ?? 210, h: feuer.h ?? 240, requisit: { typ: 'feuer', staerke }, schatten: false, platzhalter: true, hotspot: feuerHotspot });
  }
  const th = anker(v, 'thermometer');
  const fuellung = Math.max(0, Math.min(1, (t - BRUT.temperaturMin + 2) / (BRUT.temperaturMax - BRUT.temperaturMin + 4)));
  if (gibtBild('bruthaus/thermometer-leer') && gibtBild('bruthaus/thermometer-voll')) {
    objekte.push({
      art: 'bild', id: 'thermometer', anker: 'thermometer', bild: 'bruthaus/thermometer-leer', x: th.x, y: th.y, h: th.h ?? 296,
      fuellung: { bild: 'bruthaus/thermometer-voll', anteil: fuellung, ...THERMOMETER_SAEULE },
      schatten: { breite: 0.9, hoehe: 0.05, deckung: 0.2 }, hotspot: temperaturHotspot,
    });
  } else {
    objekte.push({
      art: 'requisit', id: 'thermometer', anker: 'thermometer', x: th.x, y: th.y, b: th.b ?? 60, h: th.h ?? 296, schatten: false, platzhalter: true,
      requisit: { typ: 'thermometer', temperatur: t, min: BRUT.temperaturMin, max: BRUT.temperaturMax }, hotspot: temperaturHotspot,
    });
  }
  flaechen.push({ id: 'feuerbecken', punkte: flaeche(v, 'feuerbecken'), hotspot: feuerHotspot });

  // Schierlampe auf dem Wandbord
  const sl = anker(v, 'schierlampe');
  if (s.geraete.includes('schierlampe')) {
    objekte.push({
      art: 'bild', id: 'schierlampe', anker: 'schierlampe', bild: 'labor/schierlampe', x: sl.x, y: sl.y, h: sl.h ?? 175,
      schatten: { breite: 1.05, hoehe: 0.16, deckung: 0.55, schlag: { stauchung: 0.16, scher: 62, weich: 2.5, deckung: 0.55 } },
      hotspot: { text: 'Schierlampe: Blick ins Ei – Geschlecht, Vitalität, Element', aktion: fenster({ art: 'geraet', geraet: 'schierlampe' }), zeiger: 'benutzen' },
    });
  } else {
    objekte.push({ art: 'requisit', id: 'schierlampe-frei', anker: 'schierlampe', x: sl.x, y: sl.y, b: 110, h: 26, requisit: { typ: 'staubumriss' }, schatten: false });
    flaechen.push({
      id: 'schierlampe-frei', punkte: ankerRechteck(sl, 150, sl.h ?? 175),
      hotspot: { text: `Freier Platz auf dem Bord – Schierlampe kaufen (${gold(GERAETE.schierlampe.preis)})`, aktion: fenster({ art: 'geraet', geraet: 'schierlampe' }), zeiger: 'benutzen' },
    });
  }

  // Kinderstube: bis sie gemalt ist, ein Schild an der Wand mit den Jungtieren (ohne Box bis zum Erwachsenwerden)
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
        text: `${kurzname(d)} in der Kinderstube ${posenText(pose)}${t?.entscheidungFaellig ? ' – erwachsen, Entscheidung fällig' : t ? ` – noch ${anzahl(t.wochenBisErwachsen, 'Woche', 'Wochen')} bis erwachsen` : ''}`,
        aktion: fenster({ art: 'kinderstube', drachenId: d.id }), zeiger: 'ansehen',
      },
    });
  });
  const bewohner = ks.tiere.map((t) => kurzname(s.drachen[t.drachenId]!)).join(', ');
  const ksHotspot = {
    text: `Kinderstube: ${ks.tiere.length ? bewohner : 'leer'}${faellig ? ' – erwachsen, Entscheidung fällig' : ''} (${ks.tiere.length} von ${ks.plaetze} ${ks.plaetze === 1 ? 'Platz' : 'Plätzen'})`,
    aktion: fenster({ art: 'kinderstube' }), zeiger: 'ansehen' as const,
  };
  schilder.push({
    id: 'kinderstube', x: ka.x, y: ka.y, text: 'Kinderstube', klein: ks.tiere.length ? `${bewohner}${faellig ? ' · erwachsen!' : ''}` : `${ks.plaetze - ks.frei} von ${ks.plaetze} belegt`,
    art: faellig ? 'warnung' : 'holz', hotspot: ksHotspot,
  });

  flaechen.push({ id: 'paarungsbuch', punkte: flaeche(v, 'paarungsbuch'), hotspot: { text: 'Paarungsbuch – Verpaarung planen', aktion: fenster({ art: 'paarung' }), zeiger: 'benutzen' } });
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'bruthaus');
  return {
    ...grundSzene('bruthaus', v, s, `${info.stufenName} · ${t} °C`, 'Das Bruthaus: Klicke auf ein Ei, das Thermometer, das Paarungsbuch oder die Kinderstube.'),
    objekte, flaechen, schilder,
  };
}

export const BRUTHAUS_RAUM: RaumDef = {
  id: 'bruthaus',
  varianten: BRUTHAUS_VARIANTEN,
  variante: (k) => bruthausVariante(gebaeudeStufe(k.stand, 'bruthaus')),
  aufbauen: aufbauenBruthaus,
};
