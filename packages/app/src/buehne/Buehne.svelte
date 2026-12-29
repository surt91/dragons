<!--
  Bühne: logisch 1600 × 900 Bühnenpixel (als Ganzes skaliert vom Gehäuse), breitere Räume als Panorama.

  Ebenen: Hintergrund → Requisiten, Figuren und Drachen (nach Fußpunkt gestaffelt, mit Kontaktschatten und leichter
  Farbangleichung) → Prioritätsmasken (Hintergrund noch einmal über den Figuren) → Flächen-Hotspots (SVG) →
  Namensschilder → Licht-Overlay → Titel, Pfeile, Platzhalter-Schild.

  Über allem liegt, wo der Raum eine hat, seine Einlage (einlagen.ts), etwa das Ziehen im Trophäenzimmer.

  Treffertest über die Alphamaske der Bilder bzw. Polygone; Statuszeile und Mauszeiger folgen dem Ziel. Taste H hebt
  alle Hotspots hervor. In Räumen mit Ausbau ist auch der Titel ein Hotspot (`szene.titelHotspot`).
  Für Tastatur und Bildschirmleser liegt über jedem Hotspot ein unsichtbarer Knopf (Tab, Enter),
  zusammen eine Liste „Dinge im Raum“.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import Hintergrund from './Hintergrund.svelte';
  import Requisite from './Requisite.svelte';
  import Figur from './Figur.svelte';
  import SchattenEbenen from './SchattenEbenen.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { bildSchatten, maskenEbene, objektEbene, requisitSchatten, schattenEbene, umfangMitSchatten } from '../raeume/ebenen.ts';
  import { buehnenDichte } from './dichte.ts';
  import { bildMaske } from './masken.ts';
  import { bildUrl, scharfeBildUrl } from '../raeume/bildquellen.ts';
  import {
    type Alphamaske, type Lage, type Rechteck, LESEGRENZE, figurRahmenGeschaetzt, mitLesbarenTraegern, objektRahmen, objektZ, setzeBeschriftung,
    polygonRahmen, sucheTreffer, sucheTrefferFinger,
  } from '../raeume/geometrie.ts';
  import type { Flaeche, Hotspot, Objekt, Schild, Szene, Variante, Zeiger } from '../raeume/typen.ts';
  import { BUEHNE } from '../raeume/typen.ts';
  import { begrenzeBlick as begrenzen, blickFuer as blickFuerSicht, blickGrenzen, randRichtung as randRichtungSicht, reserveSeiten, wandert } from '../lib/komponenten/buehnenpassung.ts';
  import { entwicklerteile } from '../lib/entwicklerhilfen.ts';
  import type { Aktion, RaumId } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { bewegungReduziert } from '../lib/einstellungen.svelte.ts';
  import { EINLAGEN } from './einlagen.ts';

  interface Props {
    szene: Szene;
    /** Parameter der Route (Box: der Drache). */
    parameter?: string;
    /** CSS-Pixel je Bühnenpixel (für die Pixeldichte der Drachenbilder). */
    skala: number;
    onaktion: (a: Aktion) => void;
    /** Editor-Modus: Anker, Masken und Hotspots bearbeiten (nur Entwicklung). */
    editor?: boolean;
    oneditor?: (v: Variante) => void;
    /** Anfangsblick im Panorama (0 … 1), z. B. für Aufnahmen. */
    startBlick?: number;
    /** Sichtbare Breite in Bühnenpixeln (≥ 1600; breite Formate zeigen mehr vom Raum, buehnenpassung.ts). */
    sicht?: number;
    /** Ein Fenster liegt über der Bühne: Bewegungen der Figuren und Animationen der Bühne halten an. */
    ruht?: boolean;
    /** Optionales Lehrjahr-Tutorial: hebt passende Hotspots auf der Bühne hervor. */
    tutorialZiel?: (aktion: Aktion) => boolean;
  }

  let { szene: aufgebaut, parameter, skala, onaktion, editor = false, oneditor, startBlick, sicht = BUEHNE.breite, ruht = false, tutorialZiel }: Props = $props();

  /** Kleinste Schrift der Bühne in Bühnenpixeln (im Stil: `--schrift-mindestens`). */
  const lesegrenze = $derived(LESEGRENZE / skala);
  /** Die Szene, wie sie steht: Namensschilder größer, wo der Name sonst nicht ganz daraufpasst. Der Editor zeigt die Rohmaße. */
  const szene = $derived(editor ? aufgebaut : mitLesbarenTraegern(aufgebaut, lesegrenze));
  /** Seitenreserve des Raumbilds (Bühnenpixel links und rechts über den Kern hinaus; Raumdaten `seitenreserve`, optional). */
  const reserve = $derived(szene.variante.seitenreserve ?? 0);
  const reserveLinks = $derived(reserveSeiten(reserve).links);
  // Nur Panoramen (Kern breiter als 1600) wandern; die Seitenreserve ist Zierde: Räume ohne Panorama stehen mittig,
  // ohne Schiebepfeile und ohne Scrollen, und zeigen von der Reserve so viel, wie das Format hergibt.
  const kernPanorama = $derived(szene.breite > BUEHNE.breite);
  const begrenzeBlick = (b: number, breite: number): number => (breite > BUEHNE.breite ? begrenzen(b, breite, reserve, sicht) : (breite - sicht) / 2);
  const maxBlick = (breite: number): number => blickGrenzen(breite, reserve, sicht).max;
  const minBlick = (breite: number): number => blickGrenzen(breite, reserve, sicht).min;
  const randRichtung = (x: number, breite: number): -1 | 0 | 1 => (breite > BUEHNE.breite ? randRichtungSicht(x, breite, reserve, sicht) : 0);
  const blickFuer = (b: number, x0: number, x1: number, breite: number, rand?: number): number => (breite > BUEHNE.breite ? blickFuerSicht(b, x0, x1, breite, reserve, sicht, rand) : (breite - sicht) / 2);
  const panorama = $derived(kernPanorama && wandert(szene.breite, reserve, sicht));

  let buehne = $state<HTMLElement | null>(null);
  let blick = $state(0);
  /** Gemeldete Lagen der Figuren, mit dem Raum-Schlüssel (`ort|id`), damit alte Lagen beim Raumwechsel nicht zählen. */
  let lagen = $state.raw<Record<string, Lage>>({});
  let bildMasken = $state.raw<Record<string, Alphamaske | null>>({});
  type Aktiv = { art: 'objekt' | 'flaeche' | 'schild' | 'titel'; id: string; hotspot: Hotspot };
  let aktiv = $state.raw<Aktiv | null>(null);
  let richtung = $state<-1 | 0 | 1>(0);
  let blende = $state(false);
  let warteAufRaum = $state(false);
  let zeigeLadehinweis = $state(false);
  /** Verzögerung vor dem Ladehinweis (ms): schnelle Raumwechsel aus dem Cache bleiben ohne Hinweis. */
  const LADEHINWEIS_VERZUG_MS = 300;
  /** Sicherheitsfrist (ms), nach der die Raumblende spätestens öffnet. */
  const BLENDE_FRIST_MS = 6000;

  const dichte = $derived(buehnenDichte(skala, globalThis.devicePixelRatio));
  const ort = $derived(`${szene.raum}|${parameter ?? ''}|${szene.variante.id}|${szene.titel}`);
  const lageSchluessel = (id: string, raumOrt = ort): string => `${raumOrt}|${id}`;
  const figurenIds = $derived(szene.objekte.filter((o) => o.art === 'drache' || o.art === 'ei').map((o) => o.id));
  const fertigeFiguren = $derived(figurenIds.filter((id) => lageSchluessel(id) in lagen).length);
  /** Raumvariante, deren Hintergrund geladen ist. */
  let hintergrundBereitFuer = $state<string | null>(null);
  const hintergrundBereit = $derived(hintergrundBereitFuer === szene.variante.id);
  const raumBereit = $derived(hintergrundBereit && fertigeFiguren >= figurenIds.length);
  const ladeProzent = $derived(Math.min(100, Math.round(((fertigeFiguren + (hintergrundBereit ? 1 : 0)) / (figurenIds.length + 1)) * 100)));

  /**
   * Blick beim Betreten: Räume ohne Panorama mittig; im Panorama `?blick=` (0 … 1, nur der erste Raum), sonst der
   * Ausschnitt, mit dem man den Raum in dieser Sitzung verlassen hat, sonst die Mitte laut Raumdaten (`blickStart`),
   * sonst beim ersten Raum der linke Rand und danach die Mitte. Wer aus einer Box kommt, sieht dabei immer deren Tür.
   */
  function anfangsBlick(erst: boolean): number {
    if (szene.breite <= BUEHNE.breite) return (szene.breite - sicht) / 2;
    const g = blickGrenzen(szene.breite, reserve, sicht);
    if (erst && startBlick !== undefined) return g.min + startBlick * (g.max - g.min);
    const gemerkt = verlasseneBlicke.get(szene.raum);
    if (gemerkt !== undefined) return gemerkt;
    if (szene.variante.blickStart !== undefined) return szene.variante.blickStart - sicht / 2;
    return erst ? g.min : (szene.breite - sicht) / 2;
  }

  /** Je Panorama der Blick, mit dem man es verlassen hat; nur für diese Sitzung, nicht im Spielstand. */
  const verlasseneBlicke = new Map<RaumId, number>();
  type Aufenthalt = { readonly raum: RaumId; readonly parameter: string | undefined; readonly breite: number };
  let hier: Aufenthalt | null = null;

  /** Blick beim Betreten von `davor` aus; kam man aus der Box eines Drachen, ist seine Tür ganz im Bild. */
  function blickBeimBetreten(davor: Aufenthalt | null): number {
    const start = begrenzeBlick(anfangsBlick(davor === null), szene.breite);
    if (davor?.parameter === undefined) return start;
    const tuer = szene.flaechen.find(({ hotspot: { aktion: a } }) => {
      switch (a.art) {
        case 'raum': return a.raum === davor.raum && a.parameter === davor.parameter;
        // die leere Box eines Drachen, der unterwegs ist: Ihre Tür öffnet den Steckbrief
        case 'fenster': return a.fenster.art === 'steckbrief' && a.fenster.drachenId === davor.parameter;
        case 'blaettern': case 'geste': return false;
        default: return a satisfies never;
      }
    });
    if (!tuer) return start;
    const r = polygonRahmen(tuer.punkte);
    return blickFuer(start, r.x0, r.x1, szene.breite, 0);
  }

  // Raumwechsel: Blick zurücksetzen, Blende halten, bis der Hintergrund da ist und alle Figuren ihr Standbild gemeldet haben
  let blendeLauf = 0;
  $effect(() => {
    void ort;
    untrack(() => {
      const davor = hier;
      if (davor && davor.breite > BUEHNE.breite) verlasseneBlicke.set(davor.raum, blick);
      hier = { raum: szene.raum, parameter, breite: szene.breite };
      blick = blickBeimBetreten(davor);
      aktiv = null;
      richtung = 0;
      // Beim Blättern bleibt der Pfeil unter Maus und Fokus, er nennt jetzt aber den nächsten Drachen
      const unter = buehne?.querySelector<HTMLElement>('[data-buehne-schild][data-hotspot]:is(:hover, :focus)')?.dataset['buehneSchild'];
      const schild = schilder.find((s) => s.id === unter);
      if (schild) schildAktiv(schild, true);
      if (davor) {
        blendeLauf++;
        const lauf = blendeLauf;
        const reduziert = bewegungReduziert();
        zeigeLadehinweis = false;
        if (!raumBereit) {
          warteAufRaum = true;
          blende = true;
        } else {
          warteAufRaum = false;
          if (!reduziert) {
            blende = true;
            requestAnimationFrame(() => requestAnimationFrame(() => {
              if (blendeLauf === lauf) blende = false;
            }));
          } else {
            blende = false;
          }
        }
      }
    });
  });

  // Wartet die Raumblende, gibt sie frei, sobald Hintergrund und Standbilder da sind; dauert es länger, erscheint der Ladehinweis
  $effect(() => {
    if (!warteAufRaum) return;
    const lauf = blendeLauf;
    if (raumBereit) {
      warteAufRaum = false;
      if (bewegungReduziert()) {
        blende = false;
        zeigeLadehinweis = false;
      } else {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (blendeLauf !== lauf) return;
          blende = false;
          if (zeigeLadehinweis) {
            setTimeout(() => {
              if (blendeLauf === lauf) zeigeLadehinweis = false;
            }, 360);
          }
        }));
      }
      return;
    }
    const hinweis = setTimeout(() => {
      if (blendeLauf === lauf && warteAufRaum) zeigeLadehinweis = true;
    }, LADEHINWEIS_VERZUG_MS);
    const frist = setTimeout(() => {
      if (blendeLauf === lauf && warteAufRaum) {
        warteAufRaum = false;
        blende = false;
        setTimeout(() => {
          if (blendeLauf === lauf) zeigeLadehinweis = false;
        }, 360);
      }
    }, BLENDE_FRIST_MS);
    return () => {
      clearTimeout(hinweis);
      clearTimeout(frist);
    };
  });
  $effect(() => {
    void sicht;
    void reserve;
    blick = begrenzeBlick(untrack(() => blick), szene.breite);
  });

  // Raumtitel: weicht Namensschildern, Beschriftungen und Pfeilen aus (oben Mitte, oben links, oben rechts, unten
  // links, unten rechts, unten Mitte); er liegt nie über einem anderen Bedienelement der Bühne.
  const schilder = $derived(szene.schilder.filter((s) => !s.nurMitHotspots || oberflaeche.hotspotsZeigen));
  let titelEl = $state<HTMLElement | null>(null);
  let titelLage = $state<{ x: number; y: number } | null>(null);
  const HINDERNISSE = '[data-buehne-schild], [data-buehne-rosetten], [data-buehne-beschriftung], [data-buehne-platzhalter], [data-buehne-pfeil]:not([data-ende])';
  function titelPlatzieren(): void {
    if (!buehne || !titelEl) return;
    const b = buehne.getBoundingClientRect();
    if (!b.width) return;
    const s = b.width / sicht;
    const stil = getComputedStyle(buehne);
    const oben = parseFloat(stil.getPropertyValue('--sicht-oben')) || 0;
    const seite = parseFloat(stil.getPropertyValue('--sicht-seite')) || 0;
    const t = titelEl.getBoundingClientRect();
    const w = t.width / s;
    const h = t.height / s;
    const imBild = (r: DOMRect) => ({ x0: (r.left - b.left) / s, y0: (r.top - b.top) / s, x1: (r.right - b.left) / s, y1: (r.bottom - b.top) / s });
    const hindernisse = [...buehne.querySelectorAll<HTMLElement>(HINDERNISSE)].map((e) => imBild(e.getBoundingClientRect()))
      .filter((r) => r.x1 > 0 && r.x0 < sicht && r.x1 - r.x0 > 0);
    const rand = 12;
    const unten = BUEHNE.hoehe - rand - h;
    // Mitte oben: wo die Raumdaten sie wollen (Welt-x, `titelMitte`), sonst die Mitte des Ausschnitts
    const mitte = szene.variante.titelMitte !== undefined && !panorama ? szene.variante.titelMitte - blick : sicht / 2;
    const kandidaten = [
      [mitte - w / 2, oben + 10], [seite + rand, oben + 10], [sicht - seite - rand - w, oben + 10],
      [seite + rand, unten], [sicht - seite - rand - w, unten], [(sicht - w) / 2, unten],
    ] as const;
    const frei = ([x, y]: readonly [number, number]) => hindernisse.every((r) => x + w + 6 <= r.x0 || x - 6 >= r.x1 || y + h + 6 <= r.y0 || y - 6 >= r.y1);
    const wahl = kandidaten.find(frei) ?? kandidaten[0];
    if (titelLage?.x !== wahl[0] || titelLage?.y !== wahl[1]) titelLage = { x: wahl[0], y: wahl[1] };
  }
  $effect(() => {
    void ort;
    void blick;
    void skala;
    void szene;
    void schilder;
    let n = 0;
    // nach dem Aufbau (Schilder, Bilder mit Beschriftung) und wenn spät geladene Bilder die Lage ändern
    const lauf = () => {
      titelPlatzieren();
      if (++n < 4) zeit = setTimeout(lauf, 250 * n);
    };
    let zeit = setTimeout(lauf, 0);
    return () => clearTimeout(zeit);
  });

  // Alphamasken der Bild-Requisiten laden
  $effect(() => {
    for (const o of szene.objekte) {
      if (o.art !== 'bild' || !o.hotspot) continue;
      const url = bildUrl(o.bild);
      if (url in untrack(() => bildMasken)) continue;
      void bildMaske(url).then((m) => (bildMasken = { ...bildMasken, [url]: m }));
    }
  });

  function lageMelden(raumOrt: string, id: string, lage: Lage | null): void {
    const k = lageSchluessel(id, raumOrt);
    if (!lage) {
      if (k in lagen) {
        const { [k]: _weg, ...rest } = lagen;
        lagen = rest;
      }
      return;
    }
    const alt = lagen[k];
    if (alt && alt.maske === lage.maske && alt.rahmen.x0 === lage.rahmen.x0 && alt.rahmen.y0 === lage.rahmen.y0 && alt.rahmen.x1 === lage.rahmen.x1) return;
    lagen = { ...lagen, [k]: lage };
  }

  /** Rahmen eines Objekts: berechnet (Bild, Requisit) oder gemeldet (Figur); vor dem Rendern geschätzt. */
  function rahmenVon(o: Objekt): Rechteck {
    if (o.art === 'bild' || o.art === 'requisit') return objektRahmen(o)!;
    return lagen[lageSchluessel(o.id)]?.rahmen ?? figurRahmenGeschaetzt(o);
  }

  const ziele = $derived(
    szene.objekte.filter((o) => o.hotspot).map((o) => {
      const lage = o.art === 'drache' || o.art === 'ei' ? lagen[lageSchluessel(o.id)] : undefined;
      const maske = o.art === 'bild' ? (o.neunSlice ? null : bildMasken[bildUrl(o.bild)] ?? null) : o.art === 'requisit' ? null : lage?.maske ?? null;
      const gespiegelt = o.art === 'bild' ? o.spiegeln === true : lage?.gespiegelt === true;
      return { ziel: o, rahmen: rahmenVon(o), maske, gespiegelt, z: objektZ(o) };
    }),
  );
  /** Begrenzungen (Objekt und Objekt samt Schatten) aller Objekte – für den Editor. */
  const begrenzungen = $derived(
    szene.objekte.map((o) => {
      const rahmen = rahmenVon(o);
      const umfang = o.art === 'bild' ? umfangMitSchatten(rahmen, bildSchatten(o))
        : o.art === 'requisit' ? umfangMitSchatten(rahmen, requisitSchatten(o)) : (lagen[lageSchluessel(o.id)]?.umfang ?? rahmen);
      return { id: o.id, ...(o.anker ? { anker: o.anker } : {}), rahmen, umfang };
    }),
  );
  /** Alle Hotspots treffbar (Masken der Bilder geladen, Figuren gezeichnet und gemeldet): Haken `data-bereit` für Prüfwerkzeuge. */
  const zieleBereit = $derived(ziele.every((z) => z.ziel.art === 'requisit' || (z.ziel.art === 'bild' ? bildUrl(z.ziel.bild) in bildMasken : lageSchluessel(z.ziel.id) in lagen)));
  const flaechenZiele = $derived(szene.flaechen.map((f) => ({ ziel: f, punkte: f.punkte })));

  /** Liste für Tastatur und Bildschirmleser, von links nach rechts. */
  const liste = $derived(
    [
      ...ziele.map((z) => ({ art: 'objekt' as const, id: z.ziel.id, hotspot: z.ziel.hotspot!, rahmen: z.rahmen })),
      ...szene.flaechen.map((f) => ({ art: 'flaeche' as const, id: f.id, hotspot: f.hotspot, rahmen: polygonRahmen(f.punkte) })),
    ].sort((a, b) => a.rahmen.x0 - b.rahmen.x0 || a.rahmen.y0 - b.rahmen.y0),
  );

  function setzeAktiv(a: Aktiv | null): void {
    if (aktiv?.id === a?.id && aktiv?.art === a?.art) return;
    aktiv = a;
    oberflaeche.status = a ? a.hotspot.text : null;
  }

  function weltPunkt(e: PointerEvent | MouseEvent): [number, number] | null {
    if (!buehne) return null;
    const r = buehne.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * sicht, ((e.clientY - r.top) / r.height) * BUEHNE.hoehe];
  }

  // Finger und Stift schweben nicht: Ein Tippen trifft dort, wo es aufsetzt, ein waagrechtes Wischen schiebt den Blick.
  // Rand-Gleiten und Schwebetexte gehören der Maus. Was sich selbst ziehen lässt, trägt `data-kein-wischen`.
  /** Ab so vielen CSS-Pixeln wird aus dem Tippen ein Wischen. */
  const WISCH_SCHWELLE = 8;
  /** Umkreis eines Fingers in CSS-Pixeln. */
  const FINGER_RADIUS = 20;
  const WISCHT_NICHT = '[data-kein-rand], [data-kein-wischen]';
  /** Womit zuletzt gedrückt wurde (ein `click` nennt es nicht in jedem Browser). */
  let perFinger = false;
  let wisch: { id: number; x: number; blick: number } | null = null;
  let gewischt = false;

  function druecken(e: PointerEvent): void {
    perFinger = e.pointerType !== 'mouse';
    if (!perFinger || editor || !e.isPrimary) return;
    gewischt = false;
    wisch = panorama && !(e.target as HTMLElement).closest?.(WISCHT_NICHT) ? { id: e.pointerId, x: e.clientX, blick } : null;
  }

  function wischen(e: PointerEvent): void {
    if (!wisch || e.pointerId !== wisch.id) return;
    const weg = e.clientX - wisch.x;
    if (!gewischt) {
      if (Math.abs(weg) < WISCH_SCHWELLE) return;
      gewischt = true;
      buehne?.setPointerCapture(e.pointerId);
    }
    blick = begrenzeBlick(wisch.blick - weg / skala, szene.breite);
  }

  /** Der `click` nach einem Wischen löst nichts aus (`detail` 0: Tastatur, die bleibt). */
  function klickNachWischen(e: MouseEvent): void {
    if (!gewischt || e.detail === 0) return;
    gewischt = false;
    e.preventDefault();
    e.stopPropagation();
  }

  function fingerTreffer(e: MouseEvent): Hotspot | null {
    const p = weltPunkt(e);
    const t = p && sucheTrefferFinger(ziele, flaechenZiele, p[0] + blick, p[1], szene.masken, FINGER_RADIUS / skala);
    return t ? t.ziel.hotspot! : null;
  }

  function bewegen(e: PointerEvent): void {
    if (editor) return;
    if (e.pointerType !== 'mouse' && !(e.target as HTMLElement).closest?.('[data-kein-wischen]')) {
      wischen(e);
      return;
    }
    const p = weltPunkt(e);
    if (!p) return;
    // über einer Leiste der Einlage (`data-kein-rand`) wandert der Blick nicht
    const unter = document.elementFromPoint(e.clientX, e.clientY);
    const neu = unter?.closest('[data-kein-rand]') ? 0 : randRichtung(p[0], szene.breite);
    if (neu !== richtung) {
      richtung = neu;
      if (neu) scrollen();
    }
    if (richtung) {
      setzeAktiv(null);
      oberflaeche.status = richtung < 0 ? 'Nach links blicken' : 'Nach rechts blicken';
      return;
    }
    const ziel = e.target as HTMLElement;
    if (ziel.closest?.('[data-buehne-schild][data-hotspot]')) return;
    if (ziel.closest?.('[data-buehne-titel][data-hotspot]')) {
      titelAktiv(true);
      return;
    }
    const t = sucheTreffer(ziele, flaechenZiele, p[0] + blick, p[1], szene.masken);
    setzeAktiv(t ? { art: t.art, id: t.ziel.id, hotspot: t.ziel.hotspot! } : null);
  }

  function verlassen(): void {
    richtung = 0;
    setzeAktiv(null);
  }

  function klicken(e: MouseEvent): void {
    if (editor) return;
    if ((e.target as HTMLElement).closest?.('[data-buehne-schild][data-hotspot], [data-buehne-hotspots]')) return;
    const hotspot = perFinger ? fingerTreffer(e) : aktiv?.hotspot;
    if (hotspot) onaktion(hotspot.aktion);
  }

  /** Blick um einen festen Schritt schieben (Bühnenpixel): Pfeiltasten und Tippen auf ein Pfeilschild. */
  function schieben(nach: -1 | 1): void {
    blick = begrenzeBlick(blick + nach * 320, szene.breite);
  }

  /**
   * Die Pfeilschilder am Rand sehen aus wie die Blätterpfeile der Box, also schiebt auch ein Klick. Unter der Maus
   * gleitet der Blick schon (der Klick setzt ihn höchstens wieder in Gang), ein Finger schiebt um einen Schritt.
   */
  function pfeilKlicken(e: MouseEvent, nach: -1 | 1): void {
    e.stopPropagation();
    if (editor) return;
    if (richtung) scrollen();
    else schieben(nach);
  }

  let takt = 0;
  function scrollen(): void {
    cancelAnimationFrame(takt);
    const schritt = (): void => {
      if (!richtung) return;
      const neu = begrenzeBlick(blick + richtung * 16, szene.breite);
      if (neu === blick) return;
      blick = neu;
      takt = requestAnimationFrame(schritt);
    };
    takt = requestAnimationFrame(schritt);
  }

  function blickeAuf(r: Rechteck): void {
    blick = blickFuer(blick, r.x0, r.x1, szene.breite);
  }

  // Während des Wischens gehört die Geste der Bühne. Sonst gibt ihr der Browser beim Loslassen Schwung und schluckt das
  // nächste Tippen als „Anhalten“ (Chromium). Svelte meldet `touchmove` passiv an, deshalb von Hand.
  $effect(() => {
    const el = buehne;
    if (!el) return;
    const festhalten = (e: TouchEvent): void => {
      if (wisch && gewischt && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', festhalten, { passive: false });
    return () => el.removeEventListener('touchmove', festhalten);
  });

  $effect(() => {
    const el = buehne;
    if (!el) return;
    const rad = (e: WheelEvent): void => {
      if (!panorama || oberflaeche.oben) return;
      // über einer Leiste der Einlage rollt ihre Liste, nicht der Blick
      if ((e.target as HTMLElement).closest?.('[data-kein-rand]')) return;
      e.preventDefault();
      blick = begrenzeBlick(blick + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY), szene.breite);
    };
    el.addEventListener('wheel', rad, { passive: false });
    return () => el.removeEventListener('wheel', rad);
  });

  function taste(e: KeyboardEvent): void {
    if (oberflaeche.oben || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
    if (panorama && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      schieben(e.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  const Einlage = $derived(EINLAGEN[szene.raum]);

  const zeiger = $derived<Zeiger | 'pfeil' | 'warten'>(oberflaeche.beschaeftigt ? 'warten' : richtung ? 'pfeil' : (aktiv?.hotspot.zeiger ?? (aktiv ? 'benutzen' : 'pfeil')));

  // ------------------------------------------------------------------ Darstellung

  const istAktiv = (art: Aktiv['art'], id: string): boolean => aktiv?.art === art && aktiv.id === id;
  const polygonCss = (p: Flaeche['punkte']): string => `polygon(${p.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
  const punkteText = (p: Flaeche['punkte']): string => p.map((q) => q.join(',')).join(' ');
  const licht = $derived(szene.licht ?? { art: 'warm' as const });

  function schildAktiv(s: Schild, an: boolean): void {
    if (!s.hotspot) return;
    setzeAktiv(an ? { art: 'schild', id: s.id, hotspot: s.hotspot } : null);
  }

  const titelHotspot = $derived(editor ? undefined : szene.titelHotspot);

  function titelAktiv(an: boolean): void {
    setzeAktiv(an && titelHotspot ? { art: 'titel', id: 'titel', hotspot: titelHotspot } : null);
  }

  function titelKlicken(e: MouseEvent): void {
    if (!titelHotspot) return;
    e.stopPropagation();
    const { text, aktion } = titelHotspot;
    oberflaeche.vomSpieler(text, () => onaktion(aktion));
  }
</script>

<svelte:window onkeydown={taste} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Tastatur: Hotspot-Liste) -->
<div
  bind:this={buehne}
  class="raumbuehne"
  class:alle-zeigen={oberflaeche.hotspotsZeigen}
  class:winter={szene.winter}
  class:panorama
  class:ruht
  style:width="{sicht}px"
  style:--schrift-mindestens="{lesegrenze}px"
  class:editor
  data-zeiger={zeiger}
  data-buehne
  data-bereit={zieleBereit ? 'ja' : 'nein'}
  data-hotspots-zeigen={oberflaeche.hotspotsZeigen ? 'ja' : 'nein'}
  role="region"
  aria-label="Raumansicht: {szene.titel}"
  onpointerdown={druecken}
  onpointermove={bewegen}
  onpointerup={() => (wisch = null)}
  onpointercancel={() => (wisch = null)}
  onpointerleave={verlassen}
  onclickcapture={klickNachWischen}
  onclick={klicken}
>
  <div class="welt" data-buehne-welt style:width="{szene.breite}px" style:--welt-breite="{szene.breite}px" style:transform="translateX({-blick}px)">
    <div class="ebene hintergrund" aria-hidden="true" style:left="{-reserveLinks}px">
      <!-- Je Raum und Stufe neu: Ein <img> zeigt sonst das Bild des vorigen Raums, bis das neue geladen ist -->
      {#key szene.variante.id}<Hintergrund bild={szene.hintergrund} onbereit={() => (hintergrundBereitFuer = szene.variante.id)} />{/key}
    </div>

    <div class="ebene szene" aria-hidden="true">
      {#each szene.objekte as o (o.id)}
        {#if o.art === 'bild'}
          {@const r = objektRahmen(o)!}
          <SchattenEbenen lagen={bildSchatten(o)} z={schattenEbene(objektZ(o))} maske={bildUrl(o.bild)} />
          <div
            class="objekt bild-objekt"
            class:aktiv={istAktiv('objekt', o.id)}
            class:hotspot={o.hotspot !== undefined}
            data-bedienbar={o.hotspot ? '' : undefined}
            class:winterfilter={o.winterFilter}
            class:platzhalter={o.platzhalter}
            class:flackert={o.flackern !== undefined && o.flackern.length > 0}
            data-id={o.id}
            style:left="{r.x0}px"
            style:top="{r.y0}px"
            style:width="{r.x1 - r.x0}px"
            style:height="{r.y1 - r.y0}px"
            style:z-index={objektEbene(objektZ(o))}
          >
            {#if o.neunSlice}
              {@const ns = o.neunSlice}
              <div
                class="bild neun-slice"
                style:border-image-source="url('{bildUrl(o.bild)}')"
                style:border-image-slice="{ns.schnitt[0]}% {ns.schnitt[1]}% {ns.schnitt[2]}% {ns.schnitt[3]}% fill"
                style:border-image-width="{ns.rand[0]}px {ns.rand[1]}px {ns.rand[2]}px {ns.rand[3]}px"
                style:border-image-repeat="stretch"
              ></div>
            {:else}
              <img class="bild" src={scharfeBildUrl(o.bild)} alt="" draggable="false" style:transform={o.spiegeln ? 'scaleX(-1)' : undefined} />
            {/if}
            {#if o.fuellung}
              {@const f = o.fuellung}
              <img
                class="bild fuellung"
                src={bildUrl(f.bild)}
                alt=""
                draggable="false"
                style:clip-path="inset({(f.v1 - (f.v1 - f.v0) * Math.max(0, Math.min(1, f.anteil))) * 100}% 0 0 0)"
              />
            {/if}
            {#if o.beschriftung}
              {@const t = o.beschriftung}
              {@const fb = (t.flaeche[2] - t.flaeche[0]) * (r.x1 - r.x0)}
              {@const fh = (t.flaeche[3] - t.flaeche[1]) * (r.y1 - r.y0)}
              <div
                class="beschriftung {t.schrift}"
                data-buehne-beschriftung
                style:left="{t.flaeche[0] * 100}%"
                style:top="{t.flaeche[1] * 100}%"
                style:width="{fb}px"
                style:height="{fh}px"
                style:rotate="{t.drehung ?? 0}deg"
              >
                {#each setzeBeschriftung(t, fb, fh, lesegrenze) as z, i (i)}<span class:gross={z.gross} style:font-size="{z.groesse}px">{z.text}</span>{/each}
              </div>
            {/if}
          </div>
          {#each o.flackern ?? [] as bildId, i (bildId)}
            {@const fr = objektRahmen({ ...o, bild: bildId })!}
            <div
              class="objekt flackerbild"
              style:left="{fr.x0}px"
              style:top="{fr.y0}px"
              style:width="{fr.x1 - fr.x0}px"
              style:height="{fr.y1 - fr.y0}px"
              style:z-index={objektEbene(objektZ(o))}
              style:--flacker-dauer="{0.9 + i * 0.37}s"
              style:--flacker-verzug="{-i * 0.29}s"
            >
              <img class="bild" src={bildUrl(bildId)} alt="" draggable="false" />
            </div>
          {/each}
        {:else if o.art === 'requisit'}
          {@const r = objektRahmen(o)!}
          <SchattenEbenen lagen={requisitSchatten(o)} z={schattenEbene(objektZ(o))} />
          <div
            class="objekt requisit"
            class:aktiv={istAktiv('objekt', o.id)}
            class:hotspot={o.hotspot !== undefined}
            data-bedienbar={o.hotspot ? '' : undefined}
            class:platzhalter={o.platzhalter}
            data-id={o.id}
            style:left="{r.x0}px"
            style:top="{r.y0}px"
            style:width="{o.b}px"
            style:height="{o.h}px"
            style:z-index={objektEbene(objektZ(o))}
          >
            <div class="bild"><Requisite requisit={o.requisit} b={o.b} h={o.h} /></div>
          </div>
        {:else}
          {#key ort}
            {@const figurOrt = ort}
            <Figur
              objekt={o}
              {dichte}
              aktiv={istAktiv('objekt', o.id)}
              {ruht}
              bewegungFrei={!warteAufRaum}
              onlage={(id, lage) => lageMelden(figurOrt, id, lage)}
            />
          {/key}
        {/if}
      {/each}
      {#each szene.masken as m, i (i)}
        <div class="maske" style:width="{szene.breite}px" style:z-index={maskenEbene(m)} style:clip-path={polygonCss(m)}>
          <div class="maske-bild" style:left="{-reserveLinks}px">{#key szene.variante.id}<Hintergrund bild={szene.hintergrund} />{/key}</div>
        </div>
      {/each}
    </div>

    <svg class="ebene flaechen" viewBox="0 0 {szene.breite} {BUEHNE.hoehe}" preserveAspectRatio="none" aria-hidden="true">
      {#each szene.flaechen as f (f.id)}
        <polygon class="flaeche" class:aktiv={istAktiv('flaeche', f.id)} points={punkteText(f.punkte)} data-bedienbar />
      {/each}
    </svg>

    <div class="ebene schilder">
      {#each schilder as s (s.id)}
        <svelte:element
          this={s.hotspot ? 'button' : 'div'}
          type={s.hotspot ? 'button' : undefined}
          class="schild {s.art ?? 'messing'}"
          class:aktiv={istAktiv('schild', s.id)}
          data-buehne-schild={s.id}
          data-hotspot={s.hotspot ? '' : undefined}
          aria-label={s.hotspot?.text}
          style:left="clamp(calc(var(--sicht-seite, 0px) + 90px), {s.x}px, calc(var(--welt-breite) - var(--sicht-seite, 0px) - 90px))"
          style:top="clamp(calc(var(--sicht-oben, 0px) + 36px), {s.y}px, calc(900px - var(--sicht-unten, 0px) - 36px))"
          role={s.hotspot ? undefined : 'presentation'}
          aria-hidden={s.nurMitHotspots}
          onpointerenter={() => schildAktiv(s, true)}
          onpointerleave={() => schildAktiv(s, false)}
          onfocus={() => schildAktiv(s, true)}
          onblur={() => schildAktiv(s, false)}
          onclick={(e: MouseEvent) => {
            e.stopPropagation();
            if (s.hotspot && !editor) onaktion(s.hotspot.aktion);
          }}
        >
          {#if s.zeichen}<Piktogramm name={s.zeichen} />{/if}
          {#if s.text}<span class="schild-text">{s.text}</span>{/if}
          {#if s.klein}<small>{s.klein}</small>{/if}
          {#if s.rosetten?.length}
            <span class="rosetten" data-buehne-rosetten aria-hidden="true">
              {#each s.rosetten.slice(0, 5) as r, i (i)}<span class="rosette {r}"></span>{/each}
              {#if s.rosetten.length > 5}<span class="mehr">+{s.rosetten.length - 5}</span>{/if}
            </span>
          {/if}
        </svelte:element>
      {/each}
    </div>

    <nav class="hotspot-liste" data-buehne-hotspots aria-label="Dinge im Raum: {szene.titel}" inert={editor || oberflaeche.oben !== undefined}>
      <ul>
        {#each liste as h (`${h.art}-${h.id}`)}
          <li>
            <button
              type="button"
              tabindex="0"
              style:left="{h.rahmen.x0}px"
              style:top="{h.rahmen.y0}px"
              style:width="{h.rahmen.x1 - h.rahmen.x0}px"
              style:height="{h.rahmen.y1 - h.rahmen.y0}px"
              onfocus={() => {
                setzeAktiv({ art: h.art, id: h.id, hotspot: h.hotspot });
                blickeAuf(h.rahmen);
              }}
              onblur={() => setzeAktiv(null)}
              onclick={(e) => {
                e.stopPropagation();
                onaktion(h.hotspot.aktion);
              }}
            >{h.hotspot.text}</button>
          </li>
        {/each}
      </ul>
    </nav>

    {#if tutorialZiel && !editor}
      {#each liste.filter((h) => tutorialZiel(h.hotspot.aktion)) as h (`tut-${h.art}-${h.id}`)}
        <div
          class="tutorial-ziel"
          data-tutorial-ziel
          aria-hidden="true"
          style:left="{h.rahmen.x0}px"
          style:top="{h.rahmen.y0}px"
          style:width="{h.rahmen.x1 - h.rahmen.x0}px"
          style:height="{h.rahmen.y1 - h.rahmen.y0}px"
        ></div>
      {/each}
    {/if}

  </div>

  {#if entwicklerteile && editor && oneditor}
    <!-- Editor (nur Entwicklung): erst bei Bedarf geladen -->
    {#await entwicklerteile.editor() then m}<m.default variante={szene.variante} {blick} breite={szene.breite} {begrenzungen} onaenderung={oneditor} />{/await}
  {/if}

  <div class="licht {licht.art}" style:--lx="{(licht.x ?? 0.15) * 100}%" style:--ly="{(licht.y ?? 0) * 100}%" aria-hidden="true"></div>

  {#if Einlage && !editor}
    <Einlage {szene} {blick} {sicht} aktiv={aktiv ? { art: aktiv.art, id: aktiv.id } : null} />
  {/if}

  {#if panorama}
    {@const linksEnde = blick <= minBlick(szene.breite)}
    {@const rechtsEnde = blick >= maxBlick(szene.breite)}
    <div class="buehne-pfeil links" class:aktiv={richtung < 0} class:ende={linksEnde} data-buehne-pfeil="links" data-ende={linksEnde ? '' : undefined} aria-hidden="true" onclick={(e) => pfeilKlicken(e, -1)}><Piktogramm name="pfeilLinks" /></div>
    <div class="buehne-pfeil rechts" class:aktiv={richtung > 0} class:ende={rechtsEnde} data-buehne-pfeil="rechts" data-ende={rechtsEnde ? '' : undefined} aria-hidden="true" onclick={(e) => pfeilKlicken(e, 1)}><Piktogramm name="pfeilRechts" /></div>
  {/if}

  <svelte:element
    this={titelHotspot ? 'button' : 'div'}
    bind:this={titelEl}
    type={titelHotspot ? 'button' : undefined}
    class="raumtitel"
    class:aktiv={istAktiv('titel', 'titel')}
    class:gelegt={titelLage !== null}
    data-buehne-titel
    data-hotspot={titelHotspot ? '' : undefined}
    style:left={titelLage ? `${titelLage.x}px` : undefined}
    style:top={titelLage ? `${titelLage.y}px` : undefined}
    style:max-width={szene.variante.titelBreite ? `${szene.variante.titelBreite}px` : undefined}
    style:white-space={szene.variante.titelBreite ? 'normal' : undefined}
    style:text-align={szene.variante.titelBreite ? 'center' : undefined}
    style:overflow-wrap={szene.variante.titelBreite ? 'anywhere' : undefined}
    style:hyphens={szene.variante.titelBreite ? 'auto' : undefined}
    role={titelHotspot ? undefined : 'presentation'}
    aria-hidden={titelHotspot ? undefined : 'true'}
    aria-label={titelHotspot?.text}
    inert={oberflaeche.oben !== undefined}
    onfocus={() => titelAktiv(true)}
    onblur={() => titelAktiv(false)}
    onclick={titelKlicken}
  >{szene.titel}{#if titelHotspot}<span class="raumtitel-zeichen"><Piktogramm name="hammer" /></span>{/if}</svelte:element>
  {#if szene.platzhalter}
    <div class="platzhalter-schild" data-buehne-platzhalter aria-hidden="true">Platzhalter · {szene.platzhalter}</div>
  {/if}
  <div class="blende" class:an={blende} data-buehne-laden={warteAufRaum ? '' : undefined} aria-hidden={!zeigeLadehinweis}>
    {#if zeigeLadehinweis}
      <div class="blende-ladehinweis" role="status" aria-live="polite">
        <p class="blende-ladetitel">{szene.titel}</p>
        <div
          class="blende-ladebalken"
          role="progressbar"
          aria-label="Raum wird aufgebaut"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={ladeProzent}
          aria-valuetext="{ladeProzent} Prozent"
        >
          <div class="blende-ladefuellung" style:width="{ladeProzent}%"></div>
        </div>
        <p class="blende-ladetext">Raum wird aufgebaut – {ladeProzent} %</p>
      </div>
    {/if}
  </div>
</div>

<style>
  .tutorial-ziel {
    position: absolute;
    z-index: 950;
    pointer-events: none;
    border: 3px dashed var(--gold, var(--rand-stark));
    border-radius: 10px;
    box-shadow: 0 0 18px color-mix(in srgb, var(--gold, var(--rand-stark)) 55%, transparent);
    animation: tutorial-puls 2s ease-in-out infinite;
  }

  @keyframes tutorial-puls {
    0%, 100% { opacity: 0.72; }
    50% { opacity: 1; }
  }

  :global([data-bewegung='wenig']) .tutorial-ziel {
    animation: none;
    opacity: 0.9;
  }
</style>
