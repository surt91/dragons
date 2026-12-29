/**
 * Stall von vorn (raumansichten.md, Entscheidung 2026-11-08): Boxen aus `unterbringung(stand).boxen` nebeneinander,
 * jeder Drache schaut mit Hals und Kopf über seine Halbtür (Boxtür-Pose: wach mit Blick nach links oder rechts,
 * dösend, fressend am Trog). Auf dem gemalten Namensschild am Sturz steht nur der Name; ist der Drache unterwegs oder
 * geschont oder trägt er einen Ehrentitel, hängt darunter ein Holzschild (`haengeschild`, höchstens eines je Box). An der Tür
 * hängen die Rosetten der Titel und der Trog mit dem Futter laut Plan; eine freie Box bleibt leer (das dunkle Innere mit
 * Balken und Stroh gehört zum Raumbild).
 * Notunterbringung im Gang mit Warnschild, gemalte Schiefertafel mit dem Plan der Jahreszeit (Vorhaben, besondere
 * Tage), Stallbursche und Coaches im Gang (Coaches mit gebauter Anlage stehen auf dem Trainingsplatz).
 *
 * Die Drachen folgen dem zentralen Darstellungsmaßstab (drachenmassstab.ts, Raumklasse `nah`). Klick auf Drache oder
 * Tür öffnet die Boxansicht. Ein Drache auf Expedition behält seine Box: Sie steht leer, das Hängeschild sagt „unterwegs“,
 * und ein Klick öffnet seinen Steckbrief (wohin, bis wann).
 */
import {
  AUFZUCHT, type Drache, type Spielstand, JAHRESZEIT_NAMEN, besondereTage, gebaeudeInfo, gebaeudeStufe,
  aussehenVon, ehrentitel, lebensphase, personalAbwesend, pokale, unterbringung, unterwegs, jahreszeitplan, schonungsGrund,
} from '@drachen/kern';
import { tuerHoehe } from '@drachen/darstellung';
import { fenster, zumRaum } from '../lib/fenster.ts';
import { gibtBild } from './bilder.ts';
import { STALL_MASSE, STALL_VARIANTEN } from './daten/stall.ts';
import {
  FIGUR_FARBEN, anker, ankerReihe, anzahl, drachenAussehen, flaeche, futterName, grundSzene, kurzname, massstabFuer,
  requisite, schonungKurz, stimmungName, trogFutter,
} from './hilfen.ts';
import { stabilerWert } from './geometrie.ts';
import { waehlePose } from './posen.ts';
import { coachesAmPlatz } from './trainingsplatz.ts';
import type { BoxtuerVariante, Flaeche, Hotspot, Objekt, RaumDef, RaumKontext, Schild, Szene, Variante } from './typen.ts';

/** Schreibfläche der gemalten Schiefertafel (Bildanteile u0, v0, u1, v1). */
const SCHIEFERTAFEL_FLAECHE = [0.17, 0.4, 0.83, 0.89] as const;
/** Messingplatte des Namensschilds und Holzfläche des Warnschilds (Bildanteile). */
export const NAMENSSCHILD_FLAECHE = [0.1, 0.25, 0.9, 0.85] as const;
const WARNSCHILD_FLAECHE = [0.12, 0.35, 0.85, 0.84] as const;
/** So weit (Bühnenpixel) über der Unterkante des Namensschilds setzen die Ketten des Hängeschilds an. */
const HAENGESCHILD_ANSATZ = 3;
/** So viel größer darf ein Namensschild werden, ohne an das der Nachbarbox zu stoßen (Türmitten ab 372 auseinander). */
const SCHILD_WAECHST_BIS = 1.7;
/** Höchstens so viele Rosetten passen auf eine Tür (weitere nennt die Statuszeile). */
const ROSETTEN_JE_TUER = 3;

/** So weit (Bühnenpixel) über dem Fuß des Trogs endet der Kopf des fressenden Drachen: mitten hinter der Vorderwand. */
const TROG_WAND = 14;

function stallVariante(stufe: number): Variante {
  return STALL_VARIANTEN[Math.min(STALL_VARIANTEN.length, Math.max(1, stufe)) - 1]!;
}

export function drachenPose(d: Drache, woche: number, futterImTrog: boolean, ort: 'box' | 'not' | 'nest' | 'wiese' = 'box') {
  return waehlePose({ id: d.id, erschoepfung: d.erschoepfung, stimmung: d.stimmung, lebensphase: lebensphase(d, woche) }, { woche, futterImTrog, ort });
}

/**
 * Standlinien am Trog (Bühnen-z, von hinten nach vorn): der Trog mit Futter, darüber der Kopf des fressenden Drachen
 * (`BoxtuerAngabe.kopfZ`), davor der vordere Rand. Alle liegen vor dem Drachen an der Tür (Standlinie: Türkante).
 */
function trogEbenen(trog: { y: number }): { trog: number; kopf: number; rand: number } {
  const rand = Math.round(trog.y);
  return { trog: rand - 2, kopf: rand - 1, rand };
}

/**
 * Boxtür-Zustand je Drache und Woche (deterministisch, nichts flackert): erschöpft bzw. schlafend → döst auf der Tür,
 * frisst laut Raumlogik (Futter im Trog) → frisst am Trog, sonst wach mit Blick nach links oder rechts. Beim Fressen
 * schaut er immer zum Trog (rechts an der Tür).
 */
export function boxtuerZustand(d: Drache, woche: number, futterImTrog: boolean): { variante: BoxtuerVariante; links: boolean } {
  const pose = drachenPose(d, woche, futterImTrog);
  const variante: BoxtuerVariante = pose === 'schlafend' ? 'doesen' : pose === 'fressend' ? 'fressen' : 'wach';
  // Fressend schaut er zum Trog rechts an der Tür, dösend legt er den Kopf neben den Trog (links), sonst läge ein kleiner
  // Kopf (Jungtier) hinter dem Trog; wach blickt er nach links oder rechts
  return { variante, links: variante === 'doesen' || (variante === 'wach' && stabilerWert(`${d.id}|${woche}|blick`) < 0.5) };
}

/**
 * Türhöhe (Welteinheiten) für Jungtiere: die des erwachsenen Tiers (gleiche Gene, ausgewachsen) – dann schaut der Kopf
 * gerade so über die Tür. Erwachsene und Alte: `undefined` (die Darstellung wählt die Höhe selbst).
 */
export function jungtierTuerHoehe(d: Drache, woche: number): number | undefined {
  const phase = lebensphase(d, woche);
  if (phase === 'adult' || phase === 'alt') return undefined;
  return tuerHoehe(aussehenVon(d, woche + AUFZUCHT.reifeWochen));
}

/**
 * Zustand auf dem Hängeschild unter dem Namensschild (Auftraggeber 2026-12-26): geschont vor Ehrentitel, sonst keines.
 * „Unterwegs“ geht beidem vor; dann ist die Box leer, und `aufbauenStall` hängt es selbst auf.
 */
function zustandAmSchild(s: Spielstand, d: Drache): Pick<Schild, 'zeichen' | 'text'> & { readonly hinweis: string } | null {
  const schonung = schonungsGrund(s, d.id), kurz = schonungKurz(s, d);
  if (schonung !== null && kurz !== null) return { zeichen: 'verband', text: kurz, hinweis: schonung };
  const titel = ehrentitel(s, d.id);
  return titel[0] !== undefined ? { zeichen: 'pokal', text: titel[0], hinweis: `${kurzname(d)}: ${titel.join(' · ')}` } : null;
}

function aufbauenStall(k: RaumKontext, v: Variante): Szene {
  const s = k.stand;
  const u = unterbringung(s);
  const objekte: Objekt[] = [];
  const flaechen: Flaeche[] = [];
  const schilder: Schild[] = [];
  const tueren = ankerReihe(v, 'tuer');
  const gemaltesSchild = gibtBild('stall/namensschild');
  const weg = new Map(unterwegs(s).map((x) => [x.drachenId, x]));

  /** Namensschild am Sturz der Box `n`: Messing mit Gravur, ohne das gemalte Bild ein Etikett. */
  const haengeSchild = (n: number, text: string, art: 'messing' | 'leer', hotspot: Hotspot): void => {
    const sa = anker(v, `schild-${n}`);
    if (gemaltesSchild) {
      objekte.push({
        art: 'bild', id: `schild-${n}`, anker: `schild-${n}`, bild: 'stall/namensschild', x: sa.x, y: sa.y, b: sa.b ?? STALL_MASSE.schild,
        beschriftung: { flaeche: NAMENSSCHILD_FLAECHE, schrift: 'gravur', zeilen: [{ text, gross: true, groesse: 1 }], waechstBis: SCHILD_WAECHST_BIS }, hotspot,
      });
    } else {
      schilder.push({ id: `schild-${n}`, x: sa.x, y: sa.y - 28, text, art, hotspot });
    }
  };
  /** Holzschild mit dem Zustand des Drachen, an der Unterkante des Namensschilds. */
  const haengeZustand = (n: number, zeichen: Schild['zeichen'], text: string, hotspot: Hotspot): void => {
    const sa = anker(v, `schild-${n}`);
    schilder.push({ id: `haengeschild-${n}`, x: sa.x, y: sa.y - HAENGESCHILD_ANSATZ, text, art: 'haengeschild', zeichen, hotspot });
  };

  u.boxen.forEach((id, i) => {
    const n = i + 1;
    const tuer = tueren[i];
    if (!tuer) return; // Variante mit weniger Boxen als Kapazität: kommt nicht vor (Test)
    const d = id ? s.drachen[id] : undefined;
    const b = tuer.b ?? 280;
    const tuerX: readonly [number, number] = [tuer.x - b / 2, tuer.x + b / 2];
    const tuerFlaeche = flaeche(v, `tuer-${n}`);
    if (!d) {
      // Freie Box: Tür zu, dahinter nur das leere Innere des Raumbilds – kein Schild, kein Trog
      flaechen.push({
        id: `tuer-${n}`, punkte: tuerFlaeche,
        hotspot: { text: 'Freie Box – ansehen', aktion: fenster({ art: 'freieBox' }), zeiger: 'ansehen' },
      });
      return;
    }
    const name = kurzname(d);
    const fort = weg.get(d.id);
    if (fort) {
      // Auf Expedition: Die Box bleibt seine, die Tür zu und dahinter leer; das Schild nennt ihn, das Hängeschild „unterwegs“
      const hotspot = { text: `${name} ist unterwegs: ${fort.name}. ${fort.zurueckText} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' as const };
      flaechen.push({ id: `tuer-${n}`, punkte: tuerFlaeche, hotspot });
      haengeSchild(n, name, 'messing', hotspot);
      haengeZustand(n, 'karte', 'unterwegs', hotspot);
      return;
    }
    const futter = trogFutter(s, d);
    const zustand = boxtuerZustand(d, s.woche, futter.length > 0);
    const zurBox = zumRaum('box', d.id);
    const jung = jungtierTuerHoehe(d, s.woche);
    // Der Hals steht etwas zur Gegenseite des Blicks, damit der Kopf in der Türöffnung bleibt
    const halsX = zustand.variante === 'fressen' ? anker(v, `fressen-${n}`).x : tuer.x + (zustand.links ? 1 : -1) * 0.12 * b;
    objekte.push({
      art: 'drache', id: `drache-${d.id}`, anker: zustand.variante === 'fressen' ? `fressen-${n}` : `tuer-${n}`, drachenId: d.id,
      aussehen: drachenAussehen(s, d.id), pose: 'stehend', x: Math.round(halsX), y: tuer.y,
      massstab: massstabFuer(v, d, tuer), spiegeln: zustand.links, schatten: false,
      boxtuer: {
        variante: zustand.variante, kante: tuer.y, tuer: tuerX, ...(jung !== undefined ? { tuerHoehe: Math.round(jung * 10) / 10 } : {}),
        ...(zustand.variante === 'fressen' ? { schnauze: [anker(v, `fressen-${n}`).x, anker(v, `fressen-${n}`).y] as const, kopfZ: trogEbenen(anker(v, `trog-${n}`)).kopf, sichtbarBis: anker(v, `trog-${n}`).y - TROG_WAND } : {}),
      },
      hotspot: { text: `${name}, ${stimmungName(d)} – Box betreten`, aktion: zurBox, zeiger: 'ansehen' },
    });
    flaechen.push({ id: `tuer-${n}`, punkte: tuerFlaeche, hotspot: { text: `Box von ${name} – betreten`, aktion: zurBox, zeiger: 'gehen' } });

    // Namensschild am Sturz, darunter das Hängeschild mit dem Zustand; ohne Namen steht dort, was zu tun ist
    const steckbrief = { aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' as const };
    if (d.benannt) haengeSchild(n, name, 'messing', { text: `${name} – Steckbrief`, ...steckbrief });
    else haengeSchild(n, 'Namen geben', 'leer', { text: `${name} – Namen geben`, aktion: fenster({ art: 'name', drachenId: d.id }), zeiger: 'benutzen' });
    const amSchild = zustandAmSchild(s, d);
    if (amSchild) haengeZustand(n, amSchild.zeichen, amSchild.text, { text: `${amSchild.hinweis} – Steckbrief`, ...steckbrief });

    // Rosetten der Titel auf der Tür (Gold vor Silber vor Bronze)
    const titel = pokale(s, d.id).sort((a, c) => a.platz - c.platz || c.woche - a.woche);
    const ra = anker(v, `rosette-${n}`);
    titel.slice(0, ROSETTEN_JE_TUER).forEach((p, j) => {
      const basis = {
        id: `rosette-${n}-${j + 1}`, anker: `rosette-${n}`, x: ra.x + j * STALL_MASSE.rosettenAbstand, y: ra.y, schatten: false as const,
        hotspot: { text: `Platz ${p.platz} bei ${p.veranstaltung} – Steckbrief`, aktion: fenster({ art: 'steckbrief', drachenId: d.id }), zeiger: 'ansehen' as const },
      };
      const bild = `requisiten/rosette-${p.art}`;
      // an der Tür ohne den Bodenschatten des Pokalbords
      objekte.push(gibtBild(bild) ? { ...basis, art: 'bild', bild, h: ra.h ?? 70, schattenEbene: false }
        : requisite(basis, { typ: 'rosette', stufe: p.art }, (ra.h ?? 70) * 0.5, ra.h ?? 70));
    });

    // Trog außen an der Tür mit dem Futter laut Plan (gemalte Varianten), vor dem Drachen. Frisst er, liegt der Kopf in
    // eigener Ebene zwischen Trog und vorderem Rand (`trogEbenen`): Das Futter verdeckt den Hals, der Kopf liegt darauf,
    // und nur der Rand verdeckt die Schnauzenspitze.
    const trog = anker(v, `trog-${n}`);
    const sorte = futter[0] ?? 'leer';
    const trogHotspot = {
      text: `Trog von ${name}: ${futter.length ? futter.map(futterName).join(', ') : 'leer'} – Futterplan`,
      aktion: fenster({ art: 'futterplan', drachenId: d.id }), zeiger: 'benutzen' as const,
    };
    const rand = gibtBild('stall/tuertrog-rand');
    objekte.push({
      art: 'bild', id: `trog-${n}`, anker: `trog-${n}`, bild: gibtBild(`stall/tuertrog-${sorte}`) ? `stall/tuertrog-${sorte}` : `stall/trog-${sorte}`,
      x: trog.x, y: trog.y, b: trog.b ?? STALL_MASSE.trog, schatten: false, z: trogEbenen(trog).trog, hotspot: trogHotspot,
    });
    if (rand) {
      objekte.push({
        art: 'bild', id: `trogrand-${n}`, anker: `trog-${n}`, bild: 'stall/tuertrog-rand', x: trog.x, y: trog.y, b: trog.b ?? STALL_MASSE.trog,
        schatten: false, schattenEbene: false, z: trogEbenen(trog).rand, hotspot: trogHotspot,
      });
    }
  });

  // Notunterbringung: Strohlager im Gang, sichtbar und mit gemaltem Warnschild an der Stirnwand
  const notAnker = ankerReihe(v, 'not');
  u.notunterbringung.forEach((id, i) => {
    const d = s.drachen[id];
    const a = notAnker[i % Math.max(1, notAnker.length)];
    if (!d || !a) return;
    const versatz = Math.floor(i / Math.max(1, notAnker.length)) * 60;
    const nr = (i % Math.max(1, notAnker.length)) + 1;
    objekte.push(requisite({ id: `stroh-${i}`, anker: `not-${nr}`, x: a.x + versatz, y: a.y + 4, z: a.y - 2, schatten: false }, { typ: 'strohlager' }, a.b ?? 260, a.h ?? 70, 'requisiten/strohlager'));
    const pose = drachenPose(d, s.woche, false, 'not');
    objekte.push({
      art: 'drache', id: `drache-${d.id}`, anker: `not-${nr}`, drachenId: d.id, aussehen: drachenAussehen(s, d.id), pose, x: a.x + versatz, y: a.y,
      massstab: massstabFuer(v, d, a), ausrichten: 'mitte', schatten: { breite: 0.6, hoehe: 0.1, deckung: 0.5 },
      hotspot: {
        text: `${kurzname(d)} hat keine Box – ansehen`,
        aktion: zumRaum('box', d.id), zeiger: 'ansehen',
      },
    });
  });
  if (u.notunterbringung.length) {
    const wa = anker(v, 'warnschild');
    const tiere = anzahl(u.notunterbringung.length, 'Tier', 'Tiere');
    const text = `${tiere} ohne Box`;
    const hotspot = { text: `Notunterbringung: ${text} – Stall ausbauen`, aktion: fenster({ art: 'ausbau', gebaeude: 'stall' }), zeiger: 'benutzen' as const };
    if (gibtBild('stall/warnschild')) {
      objekte.push({
        art: 'bild', id: 'warnschild', anker: 'warnschild', bild: 'stall/warnschild', x: wa.x, y: wa.y, h: wa.h ?? STALL_MASSE.warnschild,
        beschriftung: { flaeche: WARNSCHILD_FLAECHE, schrift: 'tinte', drehung: 1, zeilen: [{ text: tiere, gross: true }, { text: 'ohne Box', gross: true }] },
        hotspot,
      });
    } else {
      schilder.push({ id: 'schild-not', x: wa.x, y: wa.y - 60, text: 'Notunterbringung', klein: text, art: 'warnung', hotspot });
    }
  }

  // Gemalte Schiefertafel mit dem Plan der Jahreszeit (Kreideschrift); ohne Bild ein gezeichneter Platzhalter
  const tafel = anker(v, 'tafel');
  const plan = jahreszeitplan(s);
  const tage = besondereTage(s);
  const tafelHotspot = {
    text: `Plan der Jahreszeit: ${plan.vorhaben?.name ?? 'noch kein Vorhaben'} – öffnen`,
    aktion: fenster({ art: 'jahreszeit' }), zeiger: 'benutzen' as const,
  };
  const kreide = [{ text: JAHRESZEIT_NAMEN[plan.jahreszeit], kurz: '' }, { text: plan.vorhaben ? '✓' : '?', gross: true, groesse: 1.9 }, { text: `Tage: ${tage.uebrig}`, kurz: `${tage.uebrig}/${tage.gesamt}` }];
  if (gibtBild('stall/schiefertafel')) {
    objekte.push({
      art: 'bild', id: 'tafel', anker: 'tafel', bild: 'stall/schiefertafel', x: tafel.x, y: tafel.y, h: tafel.h ?? 170,
      beschriftung: { flaeche: SCHIEFERTAFEL_FLAECHE, zeilen: kreide, schrift: 'kreide', drehung: -1.5 },
      schatten: { breite: 0.9, hoehe: 0.08, deckung: 0.25 }, hotspot: tafelHotspot,
    });
  } else {
    objekte.push({
      art: 'requisit', id: 'tafel', anker: 'tafel', x: tafel.x, y: tafel.y, b: tafel.b ?? 130, h: tafel.h ?? 104, schatten: false, platzhalter: true,
      requisit: { typ: 'tafel', titel: kreide[0]!.text, zeilen: kreide.slice(1).map((z) => z.text) }, hotspot: tafelHotspot,
    });
  }

  // Personal im Gang: Stallbursche und Coaches (Menschen sind in Drachenräumen klein, ≈ 230 px). Coaches, deren Anlage
  // gebaut ist, stehen auf dem Trainingsplatz (ADR 0022).
  const amPlatz = coachesAmPlatz(s);
  const coaches = s.personal.filter((p) => p.rolle === 'coach' && !amPlatz.has(p.id) && !personalAbwesend(s, p));
  ankerReihe(v, 'person').forEach((a, i) => {
    const p = coaches[i];
    if (!p) return;
    objekte.push(requisite({
      id: `person-${p.id}`, anker: `person-${i + 1}`, x: a.x, y: a.y, schatten: { breite: 0.9, hoehe: 0.12, deckung: 0.45 },
      hotspot: { text: `${p.name} – Gespräch`, aktion: fenster({ art: 'person', personalId: p.id }), zeiger: 'sprechen' },
    }, { typ: 'figur', name: p.name, farbe: FIGUR_FARBEN[i % FIGUR_FARBEN.length]! }, (a.h ?? STALL_MASSE.person) * 0.42, a.h ?? STALL_MASSE.person, `figuren/${p.id}`));
  });

  flaechen.push({ id: 'ausgang', punkte: flaeche(v, 'ausgang'), hotspot: { text: 'Hinaus zur Übersicht', aktion: zumRaum('hof'), zeiger: 'gehen' } });

  const info = gebaeudeInfo(s, 'stall');
  const not = u.notunterbringung.length ? ` · ${u.notunterbringung.length} in Notunterbringung` : '';
  return {
    ...grundSzene('stall', v, s, `${info.stufenName} · ${u.boxen.filter(Boolean).length} von ${info.kapazitaet} Boxen belegt${not}`),
    objekte, flaechen, schilder,
  };
}

export const STALL_RAUM: RaumDef = {
  id: 'stall',
  name: 'Stall',
  zurueck: () => 'hof',
  leistenEintrag: 'stall',
  ausbau: 'stall',
  varianten: STALL_VARIANTEN,
  variante: (k) => stallVariante(gebaeudeStufe(k.stand, 'stall')),
  aufbauen: aufbauenStall,
};
