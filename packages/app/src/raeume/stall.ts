/**
 * Stall: Boxen aus `unterbringung(stand).boxen`, je Drache in einer Pose nach seinem Zustand, Namensschild mit
 * Rosetten, Trog mit dem Futter laut Plan vorn in der Box (der fressende Drache steht dahinter); Notunterbringung im
 * Gang; gemalte Schiefertafel mit dem Wochenprogramm; Stallbursche und Coaches.
 *
 * Die Drachen folgen dem zentralen Darstellungsmaßstab (drachenmassstab.ts, Raumklasse `nah`) und bleiben in ihrer
 * Box (Anker `box-i` mit der Öffnungsbreite `b` als Grenze).
 */
import {
  type Drache, freieTagewerke, gebaeudeInfo, gebaeudeStufe, KOSTEN, lebensphase, pokale, TAGEWERKE_JE_WOCHE,
  unterbringung,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { STALL_VARIANTEN } from './daten/stall.ts';
import {
  anker, ankerReihe, anzahl, artVon, boxGrenzen, drachenAussehen, flaeche, futterName, grundSzene, kurzname,
  massstabFuer, requisite, stimmungName, trogFutter,
} from './hilfen.ts';
import { rechteck } from './geometrie.ts';
import { posenText, waehlePose } from './posen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Farben der Platzhalter-Figuren (bis Personal gemalt ist). */
export const FIGUR_FARBEN = ['#5a6e3a', '#7a3a2a', '#3a4e6e', '#6e5a2a', '#5a3a6e'] as const;

/** Schreibfläche der gemalten Schiefertafel (Bildanteile u0, v0, u1, v1). */
export const SCHIEFERTAFEL_FLAECHE = [0.15, 0.3, 0.85, 0.86] as const;

export function stallVariante(stufe: number): Variante {
  return STALL_VARIANTEN[Math.min(STALL_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export function drachenPose(d: Drache, woche: number, futterImTrog: boolean, ort: 'box' | 'not' | 'nest' | 'wiese' = 'box') {
  return waehlePose({ id: d.id, erschoepfung: d.erschoepfung, stimmung: d.stimmung, lebensphase: lebensphase(d, woche) }, { woche, futterImTrog, ort });
}

export function aufbauenStall(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const u = unterbringung(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const boxAnker = ankerReihe(v, 'box');

  u.boxen.forEach((id, i) => {
    const n = i + 1;
    const box = boxAnker[i];
    if (!box) return; // Variante mit weniger Boxen als Kapazität: kommt nicht vor (Test)
    const d = id ? s.drachen[id] : undefined;
    const trog = anker(v, `trog-${n}`);
    const schild = anker(v, `schild-${n}`);
    if (d) {
      const futter = trogFutter(s, d);
      const pose = drachenPose(d, s.woche, futter.length > 0);
      const ort = pose === 'fressend' ? anker(v, `fressen-${n}`) : box;
      const name = kurzname(d);
      const grenzen = boxGrenzen(box);
      objekte.push({
        art: 'drache', id: `drache-${d.id}`, anker: pose === 'fressend' ? `fressen-${n}` : `box-${n}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose,
        x: ort.x, y: ort.y, massstab: massstabFuer(v, d, ort),
        ausrichten: pose === 'fressend' ? 'auge' : 'mitte', ...(grenzen ? { grenzen } : {}),
        schatten: { breite: 0.62, hoehe: 0.1, deckung: 0.55, schlag: { stauchung: 0.14, scher: 60, weich: 4, deckung: 0.35 } },
        hotspot: { text: `${name} (${artVon(d)}, ${stimmungName(d)}) ${posenText(pose)} – Box betreten`, aktion: zumRaum('box', d.id), zeiger: 'ansehen' },
      });
      const rosetten = pokale(s, d.id).map((p) => p.art);
      schilder.push({
        id: `schild-${n}`, x: schild.x, y: schild.y, text: d.benannt ? name : 'Namen geben', klein: d.benannt ? artVon(d) : d.kennzeichen,
        art: d.benannt ? 'messing' : 'leer', ...(rosetten.length ? { rosetten } : {}),
        hotspot: d.benannt
          ? { text: `Namensschild von ${name} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' }
          : { text: `${name} hat noch keinen Namen – Namen geben`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' },
      });
      const sorte = futter[0];
      objekte.push({
        art: 'bild', id: `trog-${n}`, anker: `trog-${n}`, bild: `stall/trog-${sorte ?? 'leer'}`, x: trog.x, y: trog.y, b: trog.b ?? 200,
        schatten: { breite: 1, hoehe: 0.2, deckung: 0.55, schlag: { stauchung: 0.25, scher: 58, weich: 3, deckung: 0.45 } },
        hotspot: {
          text: `Futtertrog von ${name}: ${futter.length ? futter.map(futterName).join(', ') : 'leer'} – Futterplan ändern`,
          aktion: fenster({ art: 'futterplan', drachenId: d.id }), zeiger: 'benutzen',
        },
      });
    } else {
      schilder.push({ id: `schild-${n}`, x: schild.x, y: schild.y, text: 'frei', art: 'leer' });
      const halb = (box.b ?? 380) / 2;
      flaechen.push({
        id: `box-${n}`, punkte: rechteck(box.x - halb, box.y - 500, box.x + halb, box.y + 20),
        hotspot: { text: 'Freie Box – neue Drachen gibt es beim Händler in der Stadt', aktion: fenster({ art: 'freieBox' }), zeiger: 'ansehen' },
      });
      objekte.push({ art: 'bild', id: `trog-${n}`, anker: `trog-${n}`, bild: 'stall/trog-leer', x: trog.x, y: trog.y, b: trog.b ?? 200, schatten: { breite: 1, hoehe: 0.2, deckung: 0.5, schlag: { stauchung: 0.25, scher: 58, weich: 3, deckung: 0.45 } } });
    }
  });

  // Notunterbringung: Strohlager im Gang, sichtbar und mit Warnschild
  const notAnker = ankerReihe(v, 'not');
  u.notunterbringung.forEach((id, i) => {
    const d = s.drachen[id];
    const a = notAnker[i % Math.max(1, notAnker.length)];
    if (!d || !a) return;
    const versatz = Math.floor(i / Math.max(1, notAnker.length)) * 60;
    objekte.push(requisite({ id: `stroh-${i}`, anker: `not-${(i % Math.max(1, notAnker.length)) + 1}`, x: a.x + versatz, y: a.y + 4, z: a.y - 2, schatten: false }, { typ: 'strohlager' }, a.b ?? 260, a.h ?? 70, 'requisiten/strohlager'));
    const pose = drachenPose(d, s.woche, false, 'not');
    objekte.push({
      art: 'drache', id: `drache-${d.id}`, anker: `not-${(i % Math.max(1, notAnker.length)) + 1}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose, x: a.x + versatz, y: a.y,
      massstab: massstabFuer(v, d, a), ausrichten: 'mitte', schatten: { breite: 0.6, hoehe: 0.1, deckung: 0.5 },
      hotspot: {
        text: `${kurzname(d)} in der Notunterbringung (${KOSTEN.notunterbringung} Gold je Woche, drückt die Stimmung) – ansehen`,
        aktion: zumRaum('box', d.id), zeiger: 'ansehen',
      },
    });
    if (i === 0) {
      schilder.push({
        id: 'schild-not', x: a.x, y: 330, text: 'Notunterbringung', klein: `${anzahl(u.notunterbringung.length, 'Tier', 'Tiere')} ohne Box`,
        art: 'warnung', hotspot: { text: 'Zu wenig Boxen: Den Stall baust du auf der Übersicht am Bauschild aus', aktion: fenster({ art: 'ausbau', gebaeude: 'stall' }), zeiger: 'benutzen' },
      });
    }
  });

  // Gemalte Schiefertafel mit dem Wochenprogramm (Kreideschrift); ohne Bild ein gezeichneter Platzhalter
  const tafel = anker(v, 'tafel');
  const frei = freieTagewerke(s);
  const plaene = Object.keys(s.plaene).length;
  const tafelHotspot = { text: `Schiefertafel: Wochenprogramm und Futterpläne – ${anzahl(frei, 'Tagewerk', 'Tagewerke')} frei`, aktion: fenster({ art: 'wochenprogramm' }), zeiger: 'benutzen' as const };
  const kreide = [{ text: 'Tagewerke' }, { text: `${frei}/${TAGEWERKE_JE_WOCHE}`, gross: true, groesse: 1.9 }, { text: anzahl(plaene, 'Plan', 'Pläne') }];
  if (gibtBild('stall/schiefertafel')) {
    objekte.push({
      art: 'bild', id: 'tafel', anker: 'tafel', bild: 'stall/schiefertafel', x: tafel.x, y: tafel.y, h: tafel.h ?? 230,
      beschriftung: { flaeche: SCHIEFERTAFEL_FLAECHE, zeilen: kreide, schrift: 'kreide', drehung: -1.5 },
      schatten: { breite: 0.9, hoehe: 0.08, deckung: 0.25 }, hotspot: tafelHotspot,
    });
  } else {
    objekte.push({
      art: 'requisit', id: 'tafel', anker: 'tafel', x: tafel.x, y: tafel.y, b: tafel.b ?? 130, h: tafel.h ?? 104, schatten: false, platzhalter: true,
      requisit: { typ: 'tafel', titel: 'Woche', zeilen: kreide.slice(1).map((z) => z.text) }, hotspot: tafelHotspot,
    });
  }

  // Personal im Stall: Stallbursche und Coaches (Platzhalter-Figuren)
  const coaches = s.personal.filter((p) => p.rolle === 'coach');
  ankerReihe(v, 'person').forEach((a, i) => {
    const p = coaches[i];
    if (!p) return;
    objekte.push(requisite({
      id: `person-${p.id}`, anker: `person-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.45 },
      hotspot: { text: `${p.name} – Gespräch`, aktion: fenster({ art: 'person', personalId: p.id }), zeiger: 'sprechen' },
    }, { typ: 'figur', name: p.name, farbe: FIGUR_FARBEN[i % FIGUR_FARBEN.length]! }, (a.h ?? 380) * 0.42, a.h ?? 380, `figuren/${p.id}`));
  });

  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'stall');
  return {
    ...grundSzene('stall', v, s, `${info.stufenName} · ${info.belegt} von ${info.kapazitaet} Boxen`,
      'Der Stall: Klicke auf einen Drachen, einen Trog oder die Schiefertafel.'),
    objekte, flaechen, schilder,
  };
}

export const STALL_RAUM: RaumDef = {
  id: 'stall',
  varianten: STALL_VARIANTEN,
  variante: (k) => stallVariante(gebaeudeStufe(k.stand, 'stall')),
  aufbauen: aufbauenStall,
};

