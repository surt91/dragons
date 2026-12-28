<!--
  Figur auf der Bühne: Drache (Pose, Maßstab oder Porträt) bzw. Ei, mit Bodenpunkt auf dem Anker.
  Ganze Drachen sind Papierfiguren (ADR 0015): Rahmen, Alphamaske und Schatten kommen aus dem Standbild in fester
  Stellung; darüber läuft die Bewegung der Pose (Atmen, Fressen …) Bild für Bild in einem Canvas, das die ganze Bewegung
  fasst; sie beginnt im Standbild und blendet weich in ihren Lauf über. Bei reduzierter Bewegung bleibt das Standbild. Solange ein Fenster über der Bühne offen ist (`ruht`), steht die
  Bewegung im zuletzt gezeichneten Bild still und läuft danach dort weiter, wo sie stand (Haken `data-figur-bewegung`).
  In der Boxtür-Pose (gerendertes Standbild; beim Fressen kaut der Drache in wenigen gerenderten Bildern) sitzt die Türkante des Bildes auf dem Anker, beim Fressen die
  Schnauzenspitze im Trog (`BoxtuerAngabe.schnauze`); was vom Hals unter der Türkante liegt, schneidet die Bühne weg
  (die Halbtür steht davor). Gibt der Raum eine Kopfebene an (`BoxtuerAngabe.kopfZ`), steht der Kopf dort ein zweites Mal,
  beschnitten auf seinen Umriss (`RaumBitmap.kopf`): So liegt das Futter im Trog vor dem Hals und hinter dem Kopf.
  Meldet Rahmen und Alphamaske für den Treffertest an die Bühne (`onlage`). Lässt sich das Bild nicht malen (keine
  Grafik, lib/grafik.ts), steht ein gestrichelter Platzhalter im geschätzten Rahmen; er ist als Rechteck anklickbar.
-->
<script module lang="ts">
  import { Bewegungstempo, STUFEN } from '../lib/bewegungstempo.ts';
  import { drachenbilderInArbeit } from '../lib/drachenbilder.ts';

  /** Alle Drachen teilen ein Tempo: Schafft das Gerät die Bilder nicht, werden sie seltener (lib/bewegungstempo.ts). */
  const tempo = new Bewegungstempo();
  let takt = $state(tempo.takt);
  function taktNachziehen(): void {
    if (takt === tempo.takt) return;
    takt = tempo.takt;
    if (takt === 0) {
      setTimeout(() => {
        tempo.wiederVersuchen();
        taktNachziehen();
      }, tempo.pause);
    }
  }
  /** Je Bild aufrufen (alle Figuren eines Bildes teilen den Zeitstempel von requestAnimationFrame). */
  function bildGezeigt(jetzt: number): void {
    tempo.bild(jetzt, drachenbilderInArbeit());
    taktNachziehen();
  }
</script>

<script lang="ts">
  import {
    type RaumBewegung, type RaumBildOptionen, type RaumBitmap, drachenBewegung, drachenBewegungSofort, drachenRaumBild, drachenRaumBildSofort, eiRaumBild,
    eiRaumBildSofort,
  } from '../lib/drachenbilder.ts';
  import { bildAuftrag } from '../lib/bild-auftrag.svelte.ts';
  import { bewegungReduziert } from '../lib/einstellungen.svelte.ts';
  import { fade } from 'svelte/transition';
  import { grafik } from '../lib/grafik.ts';
  import BildFehler from '../lib/komponenten/BildFehler.svelte';
  import {
    type Lage, type Rechteck, drachenRahmen, figurRahmenGeschaetzt, inGrenzen, objektZ, stabilerWert,
  } from '../raeume/geometrie.ts';
  import { figurSchatten, objektEbene, schattenEbene, umfangMitSchatten } from '../raeume/ebenen.ts';
  import SchattenEbenen from './SchattenEbenen.svelte';
  import type { DrachenObjekt, EiObjekt } from '../raeume/typen.ts';

  interface Props {
    objekt: DrachenObjekt | EiObjekt;
    dichte: number;
    aktiv: boolean;
    /** Ein Fenster liegt über der Bühne: keine Bilder anfordern, die Bewegung hält an. */
    ruht: boolean;
    /**
     * Darf diese Figur ihre laufende Bewegung (eigene Papierfigur bzw. Kaustufen) schon anfordern? Solange die Bühne
     * beim Raumwechsel noch auf die Standbilder der übrigen Figuren wartet (`false`), bleiben die Bewegungsaufträge
     * zurück, damit alle Standbilder ohne Konkurrenz zuerst fertig werden.
     */
    bewegungFrei?: boolean;
    onlage: (id: string, lage: Lage | null) => void;
  }

  let { objekt: o, dichte, aktiv, ruht, bewegungFrei = true, onlage }: Props = $props();

  let bewegung = $state.raw<RaumBewegung | null>(null);
  let leinwand = $state<HTMLCanvasElement | null>(null);
  /** Leinwand der Kopfebene: zeigt dasselbe Bild der Bewegung, beschnitten auf den Umriss des Kopfes. */
  let kopfLeinwand = $state<HTMLCanvasElement | null>(null);

  /** Optionen für Standbild und Bewegung eines Drachen (Pose bzw. Porträt oder Boxtür). */
  const bildOptionen = (obj: DrachenObjekt): RaumBildOptionen => ({
    // auf der Bühne stehen nur lebende Drachen (Grauschwinges Skelett in der Wächterhalle ist gemalt)
    massstab: obj.massstab, pose: obj.pose, dichte, teilesatz: 'lebend', ...(obj.portraet ? { portraet: obj.portraet } : {}),
    ...(obj.boxtuer ? { boxtuer: obj.boxtuer.variante } : {}),
    ...(obj.boxtuer?.tuerHoehe !== undefined ? { tuerHoehe: obj.boxtuer.tuerHoehe } : {}),
  });

  const standbild = bildAuftrag<RaumBitmap>(
    () => {
      const obj = o;
      if (obj.art === 'ei') {
        const opt = { massstab: obj.massstab, dichte };
        return { sofort: () => eiRaumBildSofort(obj.ei, opt), laden: () => eiRaumBild(obj.ei, opt) };
      }
      const opt = bildOptionen(obj);
      return { sofort: () => drachenRaumBildSofort(obj.aussehen, opt), laden: () => drachenRaumBild(obj.aussehen, opt) };
    },
    { behalten: true },
  );
  const bitmap = $derived(standbild.wert);
  /** Das Bild ließ sich nicht malen. */
  const fehlt = $derived(standbild.stand === 'fehler');

  // Laufende Bewegung der Papierfigur bzw. Kauen an der Boxtür (nicht beim Porträt, nicht bei reduzierter Bewegung oder
  // zu langsamem Zeichnen)
  const bewegt = $derived(o.art === 'drache' && !o.portraet && !bewegungReduziert() && takt > 0);
  $effect(() => {
    void grafik.versuch;
    const obj = o;
    if (!bewegt || obj.art !== 'drache') {
      bewegung = null;
      return;
    }
    const opt = bildOptionen(obj);
    const sofort = drachenBewegungSofort(obj.aussehen, opt);
    bewegung = sofort ?? null;
    if (sofort || !bewegungFrei) return;
    let aktuell = true;
    drachenBewegung(obj.aussehen, opt).then((b) => {
      if (aktuell) bewegung = b;
    }, (fehler) => console.warn('Drache bleibt beim Standbild:', fehler));
    return () => {
      aktuell = false;
    };
  });

  /** Millisekunden, in denen die Bewegung beim Rückweg ins Standbild ausblendet. */
  const AUSBLENDEN_MS = 250;

  /**
   * Uhr der Bewegung: die Zeit der Seite ohne die Pausen. So läuft die Bewegung nach einem Fenster dort weiter, wo sie
   * stand, statt auf die Stellung der Uhr zu springen.
   */
  let pausiertMs = 0;
  let angehaltenSeit: number | null = null;
  const bewegungsZeit = (jetzt: number): number => (jetzt - pausiertMs) / 1000;
  /** Uhrzeit der Bewegung, zu der sie das Standbild abgelöst hat (sie blendet von dort aus dem Standbild über). */
  let beginn: { b: RaumBewegung; zeit: number } | null = null;
  $effect(() => {
    const b = bewegung, c = leinwand, still = ruht, kopfCtx = kopfLeinwand?.getContext('2d') ?? null;
    const ctx = c?.getContext('2d');
    if (!b || !c || !ctx) return;
    // jeder Drache hat seinen eigenen Atem: Versatz aus der Kennung
    const versatz = stabilerWert(o.id) * 60;
    if (beginn?.b !== b) beginn = { b, zeit: bewegungsZeit(angehaltenSeit ?? performance.now()) };
    const start = beginn.zeit;
    const zeichne = (zeit: number): void => {
      b.zeichne(ctx, zeit + versatz, zeit - start);
      if (kopfCtx) {
        kopfCtx.clearRect(0, 0, c.width, c.height);
        kopfCtx.drawImage(c, 0, 0);
      }
    };
    if (still) {
      angehaltenSeit ??= performance.now();
      tempo.neuMessen();
      // ein Bild, falls die Leinwand neu ist (sonst bliebe sie leer); sonst steht das zuletzt gezeichnete
      zeichne(bewegungsZeit(angehaltenSeit));
      return;
    }
    if (angehaltenSeit !== null) {
      pausiertMs += performance.now() - angehaltenSeit;
      angehaltenSeit = null;
    }
    // jeder Drache zeichnet zu seiner Zeit, damit nicht alle dasselbe Bild des Browsers belegen
    let naechstes = performance.now() + (stabilerWert(o.id) * 1000) / STUFEN[0], rahmen = 0;
    // auf schmalen Bildschirmen stehen viele Drachen außerhalb des Ausschnitts: Sie kosten dann nichts
    let imAusschnitt = true;
    const beobachter = new IntersectionObserver((e) => { imAusschnitt = e[e.length - 1]!.isIntersecting; }, { rootMargin: '5%' });
    beobachter.observe(c);
    const bild = (jetzt: number): void => {
      rahmen = requestAnimationFrame(bild);
      bildGezeigt(jetzt);
      if (!imAusschnitt || jetzt < naechstes) return;
      naechstes = jetzt + 1000 / Math.max(1, takt) - 2;
      zeichne(bewegungsZeit(jetzt));
    };
    zeichne(bewegungsZeit(performance.now()));
    rahmen = requestAnimationFrame(bild);
    return () => {
      cancelAnimationFrame(rahmen);
      beobachter.disconnect();
      // bis zur nächsten bewegten Figur kann Zeit vergehen (Raumwechsel)
      tempo.neuMessen();
    };
  });

  const spiegeln = $derived(o.spiegeln === true);
  const rahmen = $derived.by((): Rechteck | null => {
    if (!bitmap) return fehlt ? figurRahmenGeschaetzt(o) : null;
    if (o.art === 'drache' && o.portraet) {
      return { x0: o.x - bitmap.breite / 2, y0: o.y - bitmap.hoehe, x1: o.x + bitmap.breite / 2, y1: o.y };
    }
    if (o.art === 'drache' && o.boxtuer && bitmap.tuerkante) {
      // Senkrecht sitzt die Türkante auf der Kante der Halbtür. Waagrecht steht der Hals auf dem Anker, beim Fressen
      // das Auge über dem Trog.
      const [tx, ty] = bitmap.tuerkante;
      // Futterpose: Die Schnauzenspitze liegt am Anker im Trog (zwischen hinterem Trog und vorderem Rand). Darf der Kopf
      // dafür nicht so tief, bleibt die Türkante auf der Kante der Halbtür – sonst endete der Hals sichtbar über der Tür.
      const ziel = o.boxtuer.schnauze;
      if (o.boxtuer.variante === 'fressen' && bitmap.schnauze && ziel) {
        const r = drachenRahmen(ziel[0], ziel[1], bitmap.breite, bitmap.hoehe, bitmap.schnauze, spiegeln);
        // Das Auge bleibt über dem Trogrand (kleine Köpfe von Jungtieren verschwänden sonst dahinter)
        const augeOben = bitmap.auge ? o.boxtuer.kante - 6 - bitmap.auge[1] : r.y0;
        const y0 = Math.max(Math.min(r.y0, augeOben), o.boxtuer.kante - ty);
        return { ...r, y0, y1: y0 + bitmap.hoehe };
      }
      const bx = o.boxtuer.variante === 'fressen' && bitmap.auge ? bitmap.auge[0] : tx;
      return drachenRahmen(o.x, o.y, bitmap.breite, bitmap.hoehe, [bx, ty], spiegeln);
    }
    const bx = o.art !== 'drache' ? bitmap.boden[0]
      : o.ausrichten === 'mitte' ? bitmap.mitteX
        : o.ausrichten === 'auge' && bitmap.auge ? bitmap.auge[0] : bitmap.boden[0];
    const r = drachenRahmen(o.x, o.y, bitmap.breite, bitmap.hoehe, [bx, bitmap.boden[1]], spiegeln);
    return o.art === 'drache' ? inGrenzen(r, o.grenzen) : r;
  });

  /** Schatten-Ebenen: Kontaktschatten unter der Auflage, optional Schlagschatten (nicht beim Porträt und an der Boxtür). */
  const schatten = $derived(bitmap && rahmen && !(o.art === 'drache' && (o.portraet || o.boxtuer)) ? figurSchatten(o.schatten, rahmen, bitmap, spiegeln) : []);

  /** Ebene des Kopfes (Boxtür beim Fressen): nur mit Standlinie aus dem Raum und Umriss aus dem Bild. */
  const kopfEbene = $derived(o.art === 'drache' && o.boxtuer?.kopfZ !== undefined && bitmap?.kopf ? { z: o.boxtuer.kopfZ, maske: bitmap.kopf } : null);

  /** Beschnitt nach unten (`BoxtuerAngabe.sichtbarBis`); zu den anderen Seiten bleibt Luft für den größeren Zeichenbereich der Bewegung. */
  const beschnitt = $derived.by((): string | undefined => {
    const bis = o.art === 'drache' ? o.boxtuer?.sichtbarBis : undefined;
    return bis === undefined || !rahmen || rahmen.y1 <= bis ? undefined : `inset(-100px -100px ${rahmen.y1 - bis}px -100px)`;
  });

  $effect(() => {
    onlage(o.id, rahmen ? { rahmen, maske: bitmap?.maske ?? null, gespiegelt: bitmap ? spiegeln : false, umfang: umfangMitSchatten(rahmen, schatten) } : null);
  });
  $effect(() => () => onlage(o.id, null));

</script>

{#if bitmap && rahmen}
  <SchattenEbenen lagen={schatten} z={schattenEbene(objektZ(o))} maske={bitmap.url} />
  <div
    class="objekt figur {o.art}"
    class:aktiv
    data-id={o.id}
    data-figur={o.art}
    style:left="{rahmen.x0}px"
    style:top="{rahmen.y0}px"
    style:width="{bitmap.breite}px"
    style:height="{bitmap.hoehe}px"
    style:clip-path={beschnitt}
    style:z-index={objektEbene(objektZ(o))}
    data-figur-bewegung={bewegung ? (ruht ? 'ruht' : 'laeuft') : undefined}
  >
    <div
      class="spiegel"
      class:gespiegelt={spiegeln}
      class:ei-wackelt={o.art === 'ei' && !ruht && !bewegungReduziert()}
      style:--ei-verzug={o.art === 'ei' ? `${-(stabilerWert(o.id) * 6.5).toFixed(2)}s` : undefined}
    >
      {#if bewegung}
        <!-- Rückweg ins Standbild (zu langsam, reduzierte Bewegung): Das letzte Bild blendet über dem Standbild aus -->
        <canvas
          out:fade={{ duration: AUSBLENDEN_MS }}
          class="bild bewegt"
          bind:this={leinwand}
          width={Math.round(bewegung.breite * bewegung.dichte)}
          height={Math.round(bewegung.hoehe * bewegung.dichte)}
          style:left="{bewegung.x}px"
          style:top="{bewegung.y}px"
          style:width="{bewegung.breite}px"
          style:height="{bewegung.hoehe}px"
        ></canvas>
      {:else}
        <img class="bild" src={bitmap.url} alt="" draggable="false" width={bitmap.breite} height={bitmap.hoehe} />
      {/if}
    </div>
  </div>
  {#if kopfEbene}
    <!-- Kopfebene: dasselbe Bild noch einmal, auf den Umriss des Kopfes beschnitten, über dem, was zwischen Hals und Kopf liegt -->
    <div
      class="objekt figur drache kopfebene"
      class:aktiv
      data-figur-kopf={o.id}
      style:left="{rahmen.x0}px"
      style:top="{rahmen.y0}px"
      style:width="{bitmap.breite}px"
      style:height="{bitmap.hoehe}px"
      style:clip-path={beschnitt}
      style:z-index={objektEbene(kopfEbene.z)}
    >
      <div class="spiegel kopfmaske" class:gespiegelt={spiegeln} style:--kopf-maske="url({kopfEbene.maske})">
        {#if bewegung}
          <canvas
            out:fade={{ duration: AUSBLENDEN_MS }}
            class="bild bewegt"
            bind:this={kopfLeinwand}
            width={Math.round(bewegung.breite * bewegung.dichte)}
            height={Math.round(bewegung.hoehe * bewegung.dichte)}
            style:left="{bewegung.x}px"
            style:top="{bewegung.y}px"
            style:width="{bewegung.breite}px"
            style:height="{bewegung.hoehe}px"
          ></canvas>
        {:else}
          <img class="bild" src={bitmap.url} alt="" draggable="false" width={bitmap.breite} height={bitmap.hoehe} />
        {/if}
      </div>
    </div>
  {/if}
{:else if rahmen}
  <div
    class="objekt figur-fehlt"
    class:aktiv
    data-id={o.id}
    data-figur={o.art}
    data-figur-fehlt
    style:left="{rahmen.x0}px"
    style:top="{rahmen.y0}px"
    style:width="{rahmen.x1 - rahmen.x0}px"
    style:height="{rahmen.y1 - rahmen.y0}px"
    style:z-index={objektEbene(objektZ(o))}
  >
    <BildFehler form="figur" text={o.art === 'drache' ? 'Bild nicht verfügbar' : null} />
  </div>
{/if}

<style>
  .spiegel {
    position: relative;
    width: 100%;
    height: 100%;
  }
  .spiegel.gespiegelt {
    transform: scaleX(-1);
  }
  .spiegel.ei-wackelt {
    transform-origin: 50% 92%;
    animation: ei-wackeln 7.2s ease-in-out var(--ei-verzug, 0s) infinite;
  }
  @keyframes ei-wackeln {
    0%, 84%, 100% { transform: rotate(0deg); }
    87% { transform: rotate(-2.2deg); }
    91% { transform: rotate(2deg); }
    95% { transform: rotate(-1deg); }
  }
  :global([data-bewegung='wenig']) .spiegel.ei-wackelt {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .spiegel.ei-wackelt { animation: none; }
  }
  /* Kopfebene: nur der Umriss des Kopfes (Maske deckungsgleich mit dem Standbild; was die Bewegung darüber hinaus zeichnet, fällt weg) */
  .spiegel.kopfmaske {
    mask-image: var(--kopf-maske);
    mask-size: 100% 100%;
    mask-repeat: no-repeat;
  }
  /* Zeichenbereich der Bewegung: größer als das Standbild, an dessen Bodenpunkt ausgerichtet */
  .objekt .spiegel canvas.bewegt {
    position: absolute;
    max-width: none;
  }

  /* Keine Farbangleichung: Papierfiguren haben dasselbe Druckbild wie die Räume (stil/spiel.css). Hervorhebung mit
     Taste H wie beim Standbild: heller Papiersaum mit blauem Tintenschein */
  :global(.raumbuehne.alle-zeigen) .objekt.figur.drache:not(.aktiv) canvas.bewegt {
    filter: drop-shadow(0 0 1px #fff6dc) drop-shadow(0 0 2px #fff6dc) drop-shadow(0 0 6px rgb(29 79 145 / 0.8));
  }
</style>
