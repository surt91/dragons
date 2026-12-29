/**
 * Boxansicht eines eigenen Drachen: der Drache groß (Pose nach Zustand, Raumklasse `box` in drachenmassstab.ts), Porträt im Rahmen, Namensschild mit
 * Rosetten, Steckbrief (Pergament), Lebensbuch, Bürste und Ball als kleine Gesten ohne Wirkung (`lib/gesten.ts`, ADR 0062);
 * der Drache selbst führt zur Zuwendung (Ausflug, Technik), der Sattel für die Techniken,
 * Trog mit dem Futterplan. Pfeile am Namensschild führen zum vorigen und nächsten Drachen (lib/blaettern.ts). Schlüpflinge und Jungtiere der Kinderstube sieht man im Nest.
 */
import { type Drache, ehrentitel, lebensphase, pokale, pruefeTechnikUeben, schonungsGrund, sichtbareInfo, unterwegs } from '@drachen/kern';
import type { Geste } from '../lib/gesten.ts';
import { blaetterziele } from '../lib/blaettern.ts';
import { fenster, zumRaum, type RaumId } from '../lib/fenster.ts';
import { BOX_NEST, BOX_STALL, BOX_VARIANTEN, BOX_WIESE } from './daten/box.ts';
import {
  anker, bilderrahmen, boxGrenzen, drachenAussehen, fensterAusblick, flaeche, futterName, grundSzene, kurzname, massstabFuer, requisite, stimmungName,
  trogFutter,
} from './hilfen.ts';
import { bild, gibtBild } from './bilder.ts';
import { NAMENSSCHILD_FLAECHE, drachenPose } from './stall.ts';
import type { Flaeche, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Breite des gemalten Namensschilds über der Box (Bühnenpixel). */
const BOX_SCHILD_BREITE = 250;

/** Von der Mitte des Namensschilds bis zur Mitte der Pfeile links und rechts davon (Bühnenpixel). */
const PFEIL_ABSTAND = 190;

/** Pfeile zum vorigen und nächsten Drachen beiderseits des Namensschilds, auch an der leeren Box eines Drachen unterwegs. */
function blaetterschilder(k: RaumKontext, v: Variante, drachenId: string): Schild[] {
  const sa = anker(v, 'schild');
  const LAGE = { voriger: { x: sa.x - PFEIL_ABSTAND, zeichen: 'pfeilLinks' }, naechster: { x: sa.x + PFEIL_ABSTAND, zeichen: 'pfeilRechts' } } as const;
  return blaetterziele(k.stand, drachenId).map((z): Schild => ({
    id: `blaettern-${z.richtung}`, ...LAGE[z.richtung], y: sa.y, text: '', art: 'pfeil',
    hotspot: { text: z.text, aktion: { art: 'blaettern', drachenId: z.drachenId }, zeiger: 'gehen' },
  }));
}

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

function aufbauenBox(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const d = k.parameter ? s.drachen[k.parameter] : undefined;
  const { zurueck } = ortVon(k);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  objekte.push(...fensterAusblick(v, s, 'ausblick', 'box/ausblick'));
  const ausgangText = zurueck === 'hof' ? 'Zurück zur Übersicht' : zurueck === 'bruthaus' ? 'Zurück ins Bruthaus' : 'Zurück in den Stall';
  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: ausgangText, aktion: zumRaum(zurueck), zeiger: 'gehen' } });
  if (!d) {
    return { ...grundSzene('box', v, s, 'Boxansicht'), meldung: 'Dieser Drache lebt nicht mehr hier.', objekte, flaechen, schilder };
  }
  const name = kurzname(d);
  schilder.push(...blaetterschilder(k, v, d.id));
  const fort = unterwegs(s).find((x) => x.drachenId === d.id);
  if (fort) {
    // Auf Expedition: Die Box steht leer, bis er zurück ist
    return { ...grundSzene('box', v, s, `Box von ${name}`), meldung: `${name} ist unterwegs: ${fort.name}. ${fort.zurueckText}`, objekte, flaechen, schilder };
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

  // Porträt im Rahmen, bis an dessen Holzleisten: Der abgeschnittene Hals endet am Rahmen, nicht auf der Leinwand
  const pa = anker(v, 'portraet');
  const rahmen = bilderrahmen(pa.x, pa.y, pa.h ?? 270);
  const innen = rahmen.holzkante;
  objekte.push(requisite({ id: 'rahmen', anker: 'portraet', x: pa.x, y: pa.y, z: 5, schatten: false }, { typ: 'rahmen' }, rahmen.b, rahmen.h, 'requisiten/bilderrahmen'));
  objekte.push({
    art: 'drache', id: 'portraet', anker: 'portraet', drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose: 'stehend',
    x: (innen.x0 + innen.x1) / 2, y: innen.y1, z: 6, massstab: 1, portraet: { breite: innen.x1 - innen.x0, hoehe: innen.y1 - innen.y0 }, schatten: false,
    hotspot: { text: `Porträt von ${name} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' },
  });

  const info = sichtbareInfo(s, d.id);
  const geste = (welche: Geste, text: string) => ({
    text, aktion: { art: 'geste', geste: welche, drachenId: d.id } as const, zeiger: 'benutzen' as const,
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
    gegenstand('buerste', geste('buerste', `Bürste: ${name} bürsten`));
    gegenstand('ball', geste('ball', `Ball: mit ${name} spielen`));
    // Der Sattel führt immer zu den Techniken; geht Üben gerade nicht, sagt er schon hier, warum
    const grund = pruefeTechnikUeben(s, d.id);
    gegenstand('sattel', { text: `Sattel: Kampftechnik üben${grund ? ` – ${grund}` : ''}`, aktion: fenster({ art: 'technik', drachenId: d.id }), zeiger: 'benutzen' });
  }

  // Hort: sichtbare Andenken in drei Größen in der hinteren linken Ecke (in situ, D2; ohne Regeln)
  if (info.hort.groesse !== 0) {
    const hortAnker = `hort-${info.hort.groesse}`;
    const ha = v.anker[hortAnker] ?? v.anker['hort'];
    if (ha) {
      const stueckText = info.hort.anzahl === 1 ? '1 Andenken' : `${info.hort.anzahl} Andenken`;
      const hortBild = v.id === 'box-wiese' ? `box/wiese-hort-${info.hort.groesse}` : `box/hort-${info.hort.groesse}`;
      objekte.push(requisite({
        id: 'hort', anker: v.anker[hortAnker] ? hortAnker : 'hort', x: ha.x, y: ha.y, schatten: false,
        hotspot: {
          text: `Hort von ${name} (${stueckText}) – Hort ansehen`,
          aktion: fenster({ art: 'steckbrief', drachenId: d.id, reiter: 'hort' }),
          zeiger: 'ansehen',
        },
      }, { typ: 'hort', groesse: info.hort.groesse }, ha.b ?? 132, ha.h ?? 82, hortBild));
    }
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
        flaeche: NAMENSSCHILD_FLAECHE, schrift: 'gravur', waechstBis: 1.2, // bis an die Pfeile (`PFEIL_ABSTAND`)
        zeilen: d.benannt ? [{ text: name, gross: true }, { text: info.bindung.name, groesse: 0.7 }] : [{ text: d.kennzeichen, gross: true }, { text: 'Namen geben', groesse: 0.7 }],
      },
      hotspot: schildHotspot,
    });
  } else {
    schilder.push({
      id: 'namensschild', x: sa.x, y: sa.y, text: d.benannt ? name : 'Namen geben', klein: d.benannt ? info.bindung.name : d.kennzeichen,
      art: d.benannt ? 'messing' : 'leer', ...(rosetten.length ? { rosetten } : {}), hotspot: schildHotspot,
    });
  }

  // Eine Schonung steht in der Statuszeile, auf dem Namensschild im Stall und im Steckbrief (kein Verband mehr, Spieltest 10, Nr. 8)
  const schonung = schonungsGrund(s, d.id);

  // Der Titel, den der Drache trägt, steht beim Namen (Spieltest 2, Nr. 20)
  const ehre = ehrentitel(s, d.id)[0];
  const titel = d.benannt ? (ehre ? `${d.name}, ${ehre}` : d.name) : name;
  return {
    ...grundSzene('box', v, s, titel), ...(schonung ? { meldung: schonung } : {}),
    objekte, flaechen, schilder,
  };
}

export const BOX_RAUM: RaumDef = {
  id: 'box',
  name: 'Box',
  // zurück in den Raum, in dem der Drache wohnt
  zurueck: (k) => ortVon(k).zurueck,
  leistenEintrag: null,
  // die Ansicht einer Box; der Stall hat sein eigenes Schild
  ausbau: null,
  varianten: BOX_VARIANTEN,
  variante: (k) => ortVon(k).variante,
  aufbauen: aufbauenBox,
};
