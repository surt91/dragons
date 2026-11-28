/**
 * Boxansicht eines eigenen Drachen: der Drache groß (Pose nach Zustand, Raumklasse `box` in drachenmassstab.ts), Porträt im Rahmen, Namensschild mit
 * Rosetten, Steckbrief (Pergament), Lebensbuch, Bürste, Ball und Sattel für die Zuwendung (Schwerpunkte der Jahreszeit
 * und besondere Tage: Bürste – Pflegen und Schauvorbereitung, Ball – Spielen und Ausflug, Sattel – Training und Technik),
 * Trog mit dem Futterplan. Schlüpflinge und Jungtiere der Kinderstube sieht man im Nest.
 */
import { type Drache, ehrentitel, lebensphase, pokale, schonungsGrund, sichtbareInfo, unterwegs } from '@drachen/kern';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { BOX_NEST, BOX_STALL, BOX_VARIANTEN, BOX_WIESE } from './daten/box.ts';
import {
  anker, boxGrenzen, drachenAussehen, flaeche, futterName, grundSzene, kurzname, massstabFuer, requisite, stimmungName,
  trogFutter, verband,
} from './hilfen.ts';
import { bild, gibtBild } from './bilder.ts';
import { NAMENSSCHILD_FLAECHE, drachenPose } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Breite des gemalten Namensschilds über der Box (Bühnenpixel). */
export const BOX_SCHILD_BREITE = 250;
/** Verband eines geschonten Drachen neben dem Namensschild: Breite und Unterkante unter dem Anker `schild`. */
const BOX_VERBAND_BREITE = 120;
const BOX_VERBAND_UNTEN = 110;

/** Wo der Drache wohnt → Variante und Raum hinter der Tür. */
function ortVon(k: RaumKontext): { variante: Variante; zurueck: RaumId } {
  const d = k.parameter ? k.stand.drachen[k.parameter] : undefined;
  if (!d) return { variante: BOX_STALL, zurueck: 'stall' };
  if (d.status === 'ruhestand') return { variante: BOX_WIESE, zurueck: 'hof' };
  if (lebensphase(d, k.stand.woche) === 'schluepfling' || d.kinderstube) return { variante: BOX_NEST, zurueck: 'bruthaus' };
  return { variante: BOX_STALL, zurueck: 'stall' };
}

/**
 * Lange Drachen (überwiegend Himmelsdrache) reichen liegend und schlafend über die ganze Box. Nach rechts schauend lag
 * ihr Kopf mit dem Geweih über dem Sattel in der hinteren rechten Ecke; gespiegelt liegt der Kopf links über dem Trog
 * (der Trog steht vorn und bleibt frei) und nur das dünne Schwanzende reicht nach rechts.
 */
export function liegtLang(d: Pick<Drache, 'artanteile'>, pose: string): boolean {
  return (pose === 'schlafend' || pose === 'liegend') && (d.artanteile.himmelsdrache ?? 0) >= 0.5;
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
    return { ...grundSzene('box', v, s, 'Boxansicht', 'Dieser Drache lebt nicht mehr hier.'), objekte, flaechen, schilder };
  }
  const name = kurzname(d);
  const fort = unterwegs(s).find((x) => x.drachenId === d.id);
  if (fort) {
    // Auf Expedition: Die Box steht leer, bis er zurück ist
    return { ...grundSzene('box', v, s, `Box von ${name}`, `${name} ist unterwegs: ${fort.name}. ${fort.zurueckText}`), objekte, flaechen, schilder };
  }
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
    massstab: massstabFuer(v, d, da), ausrichten: 'mitte', ...(grenzen ? { grenzen } : {}),
    ...(liegtLang(d, pose) ? { spiegeln: true } : {}), schatten: { breite: 0.62, hoehe: 0.1, deckung: 0.55 },
    hotspot: { text: `${name}, ${stimmungName(d)} – Zuwendung`, aktion: fenster({ art: 'zuwendung', zielId: d.id }), zeiger: 'benutzen' },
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
  const zuwendung = (taetigkeit: 'pflegen' | 'spielen' | 'trainieren', text: string) => ({
    text,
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
  gegenstand('lebensbuch', { text: `Lebensbuch von ${name}`, aktion: fenster({ art: 'steckbrief', drachenId: d.id, reiter: 'lebensbuch' }), zeiger: 'ansehen' });
  if (eigen) {
    gegenstand('buerste', zuwendung('pflegen', 'Bürste: Pflegen, Schauvorbereitung'));
    gegenstand('ball', zuwendung('spielen', 'Ball: Spielen, Ausflug'));
    gegenstand('sattel', zuwendung('trainieren', 'Sattel: Trainieren, Technik üben'));
  }

  // Hort: sichtbare Andenken in drei Größen (ohne Regeln, Entscheidung 2026-11-17)
  if (info.hort.groesse !== 0 && v.anker['hort']) {
    const ha = anker(v, 'hort');
    const stueckText = info.hort.anzahl === 1 ? '1 Andenken' : `${info.hort.anzahl} Andenken`;
    objekte.push(requisite({
      id: 'hort', anker: 'hort', x: ha.x, y: ha.y, schatten: false,
      hotspot: {
        text: `Hort von ${name} (${stueckText}) – Lebensbuch`,
        aktion: fenster({ art: 'steckbrief', drachenId: d.id, reiter: 'lebensbuch' }),
        zeiger: 'ansehen',
      },
    }, { typ: 'hort', groesse: info.hort.groesse }, ha.b ?? 132, ha.h ?? 82, `requisiten/hort-${info.hort.groesse}`));
  }

  if (v.anker['trog'] && d.status === 'stall') {
    // Die Tröge je Futter liegen deckungsgleich auf einer Leinwand (in situ gezeichnet); der Anker ist deren linke
    // untere Ecke, der Fuß jedes Trogs liegt darin, wo er gezeichnet ist
    const t = anker(v, 'trog');
    const trogBild = `stall/trog-${futter[0] ?? 'leer'}`;
    const e = bild(trogBild);
    const tb = t.b ?? 235, th = (tb * e.hoehe) / e.breite;
    const [fu, fv] = e.fuss ?? [0.5, 1];
    objekte.push({
      art: 'bild', id: 'trog', anker: 'trog', bild: trogBild, x: Math.round(t.x + fu * tb), y: Math.round(t.y - (1 - fv) * th), b: tb,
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

  // Verband eines geschonten Drachen: derselbe gemalte Anhänger wie an der Boxtür, rechts neben dem Namensschild
  const schonung = schonungsGrund(s, d.id);
  if (schonung) {
    const vb = verband(s, d, {
      id: 'verband', anker: 'schild', mitteX: sa.x + BOX_SCHILD_BREITE / 2 + BOX_VERBAND_BREITE / 2 + 30, unten: sa.y + BOX_VERBAND_UNTEN,
      b: BOX_VERBAND_BREITE, hotspot: { text: `${schonung} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' },
    });
    if (vb) objekte.push({ ...vb, z: 4 });
  }

  // Der Titel, den der Drache trägt, steht beim Namen (Spieltest 2, Nr. 20)
  const ehre = ehrentitel(s, d.id)[0];
  const titel = d.benannt ? (ehre ? `${d.name}, ${ehre}` : d.name) : name;
  return {
    ...grundSzene('box', v, s, titel, schonung ?? `${name}, ${stimmungName(d)} – klicke auf Bürste, Ball oder Sattel.`),
    objekte, flaechen, schilder,
  };
}

export const BOX_RAUM: RaumDef = {
  id: 'box',
  name: 'Box',
  // zurück in den Raum, in dem der Drache wohnt
  zurueck: (k) => ortVon(k).zurueck,
  leistenEintrag: null,
  varianten: BOX_VARIANTEN,
  variante: (k) => ortVon(k).variante,
  aufbauen: aufbauenBox,
};
