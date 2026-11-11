/**
 * Boxansicht eines eigenen Drachen: der Drache groß (Pose nach Zustand, Raumklasse `box` in drachenmassstab.ts), Porträt im Rahmen, Namensschild mit
 * Rosetten, Steckbrief (Pergament), Lebensbuch, Bürste, Ball und Sattel für die Zuwendung (Schwerpunkte der Jahreszeit
 * und besondere Tage: Bürste – Pflegen und Schauvorbereitung, Ball – Spielen und Ausflug, Sattel – Training und Technik),
 * Trog mit dem Futterplan. Schlüpflinge und Jungtiere der Kinderstube sieht man im Nest.
 */
import { besondereTage, lebensphase, pokale, sichtbareInfo } from '@drachen/kern';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { BOX_NEST, BOX_STALL, BOX_VARIANTEN, BOX_WIESE } from './daten/box.ts';
import {
  anker, anzahl, artVon, boxGrenzen, drachenAussehen, flaeche, futterName, grundSzene, kurzname, massstabFuer, requisite, stimmungName,
  trogFutter,
} from './hilfen.ts';
import { bild, gibtBild } from './bilder.ts';
import { posenText } from './posen.ts';
import { NAMENSSCHILD_FLAECHE, drachenPose } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Breite des gemalten Namensschilds über der Box (Bühnenpixel). */
export const BOX_SCHILD_BREITE = 250;

/** Wo der Drache wohnt → Variante und Raum hinter der Tür. */
function ortVon(k: RaumKontext): { variante: Variante; zurueck: RaumId } {
  const d = k.parameter ? k.stand.drachen[k.parameter] : undefined;
  if (!d) return { variante: BOX_STALL, zurueck: 'stall' };
  if (d.status === 'ruhestand') return { variante: BOX_WIESE, zurueck: 'hof' };
  if (lebensphase(d, k.stand.woche) === 'schluepfling' || d.kinderstube) return { variante: BOX_NEST, zurueck: 'bruthaus' };
  return { variante: BOX_STALL, zurueck: 'stall' };
}

export function aufbauenBox(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const d = k.parameter ? s.drachen[k.parameter] : undefined;
  const { zurueck } = ortVon(k);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const ausgangText = zurueck === 'hof' ? 'Zurück zur Übersicht' : zurueck === 'bruthaus' ? 'Zurück ins Bruthaus' : 'Zurück in den Stall';
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: ausgangText, aktion: zumRaum(zurueck), zeiger: 'gehen' } });
  if (!d) {
    return { ...grundSzene('box', v, s, 'Boxansicht', 'Dieser Drache lebt nicht (mehr) im Gestüt.'), objekte, flaechen, schilder };
  }
  const name = kurzname(d);
  const eigen = d.status === 'stall' || d.status === 'ruhestand';
  const ort = v.id === 'box-stall' ? 'box' : v.id === 'box-nest' ? 'nest' : 'wiese';
  const futter = trogFutter(s, d);
  const pose = drachenPose(d, s.woche, false, ort);
  const da = anker(v, 'drache');
  const grenzen = boxGrenzen(da);

  if (v.anker['nest']) {
    const n = anker(v, 'nest');
    // Der Drache liegt zwischen hinterer und vorderer Nesthälfte
    objekte.push(requisite({ id: 'nest-hinten', anker: 'nest', x: n.x, y: n.y, z: Math.min(n.y - 120, da.y - 2), schatten: false }, { typ: 'nest', teil: 'hinten' }, n.b ?? 700, n.h ?? 190, 'requisiten/nest-hinten'));
    objekte.push(requisite({ id: 'nest-vorn', anker: 'nest', x: n.x, y: n.y, z: n.y + 2, schatten: false }, { typ: 'nest', teil: 'vorn' }, n.b ?? 700, n.h ?? 190, 'requisiten/nest-vorn'));
  }
  objekte.push({
    art: 'drache', id: `drache-${d.id}`, anker: 'drache', drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose, x: da.x, y: da.y,
    massstab: massstabFuer(v, d, da), ausrichten: 'mitte', ...(grenzen ? { grenzen } : {}), schatten: { breite: 0.62, hoehe: 0.1, deckung: 0.55 },
    hotspot: { text: `${name} (${artVon(d)}, ${stimmungName(d)}) ${posenText(pose)} – Zuwendung`, aktion: fenster({ art: 'zuwendung', zielId: d.id }), zeiger: 'benutzen' },
  });

  // Porträt im Rahmen
  const pa = anker(v, 'portraet');
  const pb = pa.b ?? 230, ph = pa.h ?? 270;
  objekte.push(requisite({ id: 'rahmen', anker: 'portraet', x: pa.x, y: pa.y, z: 5, schatten: false }, { typ: 'rahmen' }, pb, ph, 'requisiten/bilderrahmen'));
  objekte.push({
    art: 'drache', id: 'portraet', anker: 'portraet', drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose: 'stehend', x: pa.x, y: pa.y - ph * 0.1, z: 6,
    massstab: 1, portraet: { breite: pb * 0.76, hoehe: ph * 0.76 }, schatten: false,
    hotspot: { text: `Porträt von ${name} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' },
  });

  const info = sichtbareInfo(s, d.id);
  const tage = besondereTage(s).uebrig;
  const schwerpunkte = info.schwerpunkte.length ? `Schwerpunkte: ${info.schwerpunkte.join(', ')}` : 'noch kein Schwerpunkt';
  const zuwendung = (taetigkeit: 'pflegen' | 'spielen' | 'trainieren', text: string) => ({
    text: `${text} – ${schwerpunkte}; ${anzahl(tage, 'besonderer Tag', 'besondere Tage')} übrig`,
    aktion: fenster({ art: 'zuwendung', zielId: d.id, taetigkeit }), zeiger: 'benutzen' as const,
  });
  const gegenstand = (id: 'pergament' | 'lebensbuch' | 'buerste' | 'ball' | 'sattel', hotspot: Objekt['hotspot']) => {
    const a = anker(v, id);
    objekte.push(requisite({
      id, anker: id, x: a.x, y: a.y, schatten: id === 'pergament' || id === 'sattel' ? false : { breite: 0.9, hoehe: 0.16, deckung: 0.45 },
      ...(hotspot ? { hotspot } : {}),
    }, { typ: id === 'lebensbuch' ? 'buch' : id }, a.b ?? 100, a.h ?? 100, `requisiten/${id}`));
  };
  gegenstand('pergament', { text: `Steckbrief von ${name}`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' });
  gegenstand('lebensbuch', { text: `Lebensbuch von ${name} (${anzahl(d.lebensbuch.length, 'Eintrag', 'Einträge')})`, aktion: fenster({ art: 'steckbrief', drachenId: d.id, reiter: 'lebensbuch' }), zeiger: 'ansehen' });
  if (eigen) {
    gegenstand('buerste', zuwendung('pflegen', `Bürste: ${name} pflegen, Schauvorbereitung`));
    gegenstand('ball', zuwendung('spielen', `Ball: mit ${name} spielen, Ausflug`));
    gegenstand('sattel', zuwendung('trainieren', `Sattel: ${name} trainieren, Technik üben`));
  }

  if (v.anker['trog'] && d.status === 'stall') {
    const t = anker(v, 'trog');
    objekte.push({
      art: 'bild', id: 'trog', anker: 'trog', bild: `stall/trog-${futter[0] ?? 'leer'}`, x: t.x, y: t.y, b: t.b ?? 270,
      schatten: { breite: 1, hoehe: 0.2, deckung: 0.55, schlag: { stauchung: 0.25, scher: 58, weich: 4, deckung: 0.45 } },
      hotspot: { text: `Futtertrog: ${futter.length ? futter.map(futterName).join(', ') : 'leer'} – Futterplan ändern`, aktion: fenster({ art: 'futterplan', drachenId: d.id }), zeiger: 'benutzen' },
    });
  }

  const sa = anker(v, 'schild');
  const rosetten = pokale(s, d.id).map((p) => p.art);
  const schildHotspot = { text: d.benannt ? `Namensschild: ${d.name} – umbenennen` : `${name} braucht einen Namen`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' as const };
  if (gibtBild('stall/namensschild')) {
    // gemaltes Messingschild wie an der Boxtür (Mitte auf dem Anker); die Rosetten hängen im Stall an der Tür
    const e = bild('stall/namensschild');
    const b = BOX_SCHILD_BREITE;
    objekte.push({
      art: 'bild', id: 'namensschild', anker: 'schild', bild: 'stall/namensschild', x: sa.x, y: sa.y + (b * e.hoehe) / e.breite / 2, z: 4, b,
      beschriftung: {
        flaeche: NAMENSSCHILD_FLAECHE, schrift: 'gravur',
        zeilen: d.benannt ? [{ text: name, gross: true }, { text: `${info.art} · ${info.bindung.name}`, groesse: 0.7 }] : [{ text: d.kennzeichen, gross: true }, { text: 'Namen geben', groesse: 0.7 }],
      },
      hotspot: schildHotspot,
    });
  } else {
    schilder.push({
      id: 'namensschild', x: sa.x, y: sa.y, text: d.benannt ? name : 'Namen geben', klein: d.benannt ? `${info.art} · ${info.bindung.name}` : d.kennzeichen,
      art: d.benannt ? 'messing' : 'leer', ...(rosetten.length ? { rosetten } : {}), hotspot: schildHotspot,
    });
  }

  const titel = d.benannt ? `${d.name}` : name;
  return {
    ...grundSzene('box', v, s, titel, `${name}: ${info.bindung.name}, ${stimmungName(d)}. Bürste, Ball und Sattel: Zuwendung und besondere Tage.`),
    objekte, flaechen, schilder,
  };
}

export const BOX_RAUM: RaumDef = {
  id: 'box',
  varianten: BOX_VARIANTEN,
  variante: (k) => ortVon(k).variante,
  aufbauen: aufbauenBox,
};
