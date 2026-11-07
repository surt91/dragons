/**
 * Stall: Boxen aus `unterbringung(stand).boxen`, je Drache in einer Pose nach seinem Zustand, Namensschild mit
 * Rosetten, Trog mit dem Futter laut Plan; Notunterbringung im Gang; Tafel mit dem Wochenprogramm; Stallbursche
 * und Coaches.
 */
import {
  type Drache, freieTagewerke, gebaeudeInfo, gebaeudeStufe, KOSTEN, lebensphase, pokale, TAGEWERKE_JE_WOCHE,
  unterbringung,
} from '@drachen/kern';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { STALL_VARIANTEN } from './daten/stall.ts';
import {
  anker, ankerReihe, anzahl, artVon, drachenAussehen, flaeche, futterName, grundSzene, kurzname, requisite, stimmungName,
  trogFutter,
} from './hilfen.ts';
import { rechteck } from './geometrie.ts';
import { posenText, waehlePose } from './posen.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Farben der Platzhalter-Figuren (bis Personal gemalt ist). */
export const FIGUR_FARBEN = ['#5a6e3a', '#7a3a2a', '#3a4e6e', '#6e5a2a', '#5a3a6e'] as const;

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
      objekte.push({
        art: 'drache', id: `drache-${d.id}`, anker: pose === 'fressend' ? `fressen-${n}` : `box-${n}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose,
        x: ort.x, y: ort.y, massstab: v.weltmassstab * (ort.tiefe ?? 1),
        ausrichten: pose === 'fressend' ? 'auge' : 'mitte',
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
        art: 'bild', id: `trog-${n}`, anker: `trog-${n}`, bild: `stall/trog-${sorte ?? 'leer'}`, x: trog.x, y: trog.y, b: trog.b ?? 150,
        schatten: { breite: 1, hoehe: 0.2, deckung: 0.55, schlag: { stauchung: 0.25, scher: 58, weich: 3, deckung: 0.45 } },
        hotspot: {
          text: `Futtertrog von ${name}: ${futter.length ? futter.map(futterName).join(', ') : 'leer'} – Futterplan ändern`,
          aktion: fenster({ art: 'futterplan', drachenId: d.id }), zeiger: 'benutzen',
        },
      });
    } else {
      schilder.push({ id: `schild-${n}`, x: schild.x, y: schild.y, text: 'frei', art: 'leer' });
      const halb = 190 * (v.weltmassstab / 0.78);
      flaechen.push({
        id: `box-${n}`, punkte: rechteck(box.x - halb, box.y - 2.1 * halb, box.x + halb, box.y + 20),
        hotspot: { text: 'Freie Box – neue Drachen gibt es beim Händler in der Stadt', aktion: fenster({ art: 'freieBox' }), zeiger: 'ansehen' },
      });
      objekte.push({ art: 'bild', id: `trog-${n}`, anker: `trog-${n}`, bild: 'stall/trog-leer', x: trog.x, y: trog.y, b: trog.b ?? 150, schatten: { breite: 1, hoehe: 0.2, deckung: 0.5, schlag: { stauchung: 0.25, scher: 58, weich: 3, deckung: 0.45 } } });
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
      massstab: v.weltmassstab * (a.tiefe ?? 1), ausrichten: 'mitte', schatten: { breite: 0.6, hoehe: 0.1, deckung: 0.5 },
      hotspot: {
        text: `${kurzname(d)} in der Notunterbringung (${KOSTEN.notunterbringung} Gold je Woche, drückt die Stimmung) – ansehen`,
        aktion: zumRaum('box', d.id), zeiger: 'ansehen',
      },
    });
    if (i === 0) {
      schilder.push({
        id: 'schild-not', x: a.x, y: a.y - 190 * (v.weltmassstab / 0.78), text: 'Notunterbringung', klein: `${anzahl(u.notunterbringung.length, 'Tier', 'Tiere')} ohne Box`,
        art: 'warnung', hotspot: { text: 'Zu wenig Boxen: Den Stall baust du auf der Übersicht am Bauschild aus', aktion: fenster({ art: 'ausbau', gebaeude: 'stall' }), zeiger: 'benutzen' },
      });
    }
  });

  // Tafel mit dem Wochenprogramm
  const tafel = anker(v, 'tafel');
  const frei = freieTagewerke(s);
  objekte.push({
    art: 'requisit', id: 'tafel', anker: 'tafel', x: tafel.x, y: tafel.y, z: 2000, b: tafel.b ?? 130, h: tafel.h ?? 104, schatten: false,
    requisit: { typ: 'tafel', titel: 'Woche', zeilen: [`Tagewerke ${frei}/${TAGEWERKE_JE_WOCHE}`, `${Object.keys(s.plaene).length} Pläne`] },
    hotspot: { text: `Tafel: Wochenprogramm und Futterpläne – ${anzahl(frei, 'Tagewerk', 'Tagewerke')} frei`, aktion: fenster({ art: 'wochenprogramm' }), zeiger: 'benutzen' },
  });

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
      'Der Stall: Klicke auf einen Drachen, einen Trog oder die Tafel.'),
    objekte, flaechen, schilder,
  };
}

export const STALL_RAUM: RaumDef = {
  id: 'stall',
  varianten: STALL_VARIANTEN,
  variante: (k) => stallVariante(gebaeudeStufe(k.stand, 'stall')),
  aufbauen: aufbauenStall,
};

