<!--
  Figur auf der Bühne: Drache (Pose, Maßstab oder Porträt) bzw. Ei, mit Bodenpunkt auf dem Anker.
  Ganze Drachen sind Papierfiguren (ADR 0015): Rahmen, Alphamaske und Schatten kommen aus dem Standbild in fester
  Stellung; darüber läuft die Bewegung der Pose (Atmen, Fressen …) Bild für Bild in einem Canvas, das die ganze Bewegung
  fasst. Bei reduzierter Bewegung bleibt das Standbild.
  In der Boxtür-Pose (gerendertes Standbild) sitzt die Türkante des Bildes auf dem Anker, beim Fressen die
  Schnauzenspitze im Trog (`BoxtuerAngabe.schnauze`); was vom Hals unter der Türkante liegt, schneidet die Bühne weg
  (die Halbtür steht davor).
  Meldet Rahmen und Alphamaske für den Treffertest an die Bühne (`onlage`).
-->
<script module lang="ts">
  /**
   * Die Bühne schafft die Bewegung nicht (etwa ohne Grafikbeschleunigung): Liegt der mittlere Bildabstand drei Sekunden
   * hintereinander über 50 ms, bleiben ab dann alle Drachen bei ihren Standbildern – sonst hinge die Oberfläche.
   */
  const LANGSAM_MS = 50;
  let fenster = { seit: 0, bilder: 0, zuletzt: 0 };
  let langsameSekunden = 0;
  let zuLangsam = $state(false);
  /** Je Bild einmal aufrufen (alle Figuren eines Bildes teilen den Zeitstempel von requestAnimationFrame). */
  function bildGezeigt(jetzt: number): void {
    if (jetzt === fenster.zuletzt) return;
    fenster.zuletzt = jetzt;
    if (fenster.seit === 0) {
      fenster.seit = jetzt;
      return;
    }
    fenster.bilder++;
    const dauer = jetzt - fenster.seit;
    if (dauer < 1000) return;
    langsameSekunden = dauer / fenster.bilder > LANGSAM_MS ? langsameSekunden + 1 : 0;
    if (langsameSekunden >= 3) zuLangsam = true;
    fenster = { seit: jetzt, bilder: 0, zuletzt: jetzt };
  }
</script>

<script lang="ts">
  import {
    type RaumBewegung, type RaumBitmap, drachenBewegung, drachenBewegungSofort, drachenRaumBild, drachenRaumBildSofort, eiRaumBild,
    eiRaumBildSofort,
  } from '../lib/drachenbilder.ts';
  import { bewegungReduziert } from '../lib/einstellungen.svelte.ts';
  import { type Lage, type Rechteck, drachenRahmen, inGrenzen, objektZ, stabilerWert, tuerAusschnitt } from '../raeume/geometrie.ts';
  import { figurSchatten, objektEbene, schattenEbene, umfangMitSchatten } from '../raeume/ebenen.ts';
  import SchattenEbenen from './SchattenEbenen.svelte';
  import type { DrachenObjekt, EiObjekt } from '../raeume/typen.ts';

  interface Props {
    objekt: DrachenObjekt | EiObjekt;
    dichte: number;
    aktiv: boolean;
    onlage: (id: string, lage: Lage | null) => void;
  }

  let { objekt: o, dichte, aktiv, onlage }: Props = $props();

  let bitmap = $state.raw<RaumBitmap | null>(null);
  let bewegung = $state.raw<RaumBewegung | null>(null);
  let leinwand = $state<HTMLCanvasElement | null>(null);

  $effect(() => {
    const obj = o;
    let aktuell = true;
    const fertig = (b: RaumBitmap) => {
      if (aktuell) bitmap = b;
    };
    if (obj.art === 'ei') {
      const opt = { massstab: obj.massstab, dichte };
      const sofort = eiRaumBildSofort(obj.ei, opt);
      if (sofort) bitmap = sofort;
      else eiRaumBild(obj.ei, opt).then(fertig, () => {});
    } else {
      const opt = {
        massstab: obj.massstab, pose: obj.pose, dichte, ...(obj.portraet ? { portraet: obj.portraet } : {}),
        ...(obj.boxtuer ? { boxtuer: obj.boxtuer.variante } : {}),
        ...(obj.boxtuer?.tuerHoehe !== undefined ? { tuerHoehe: obj.boxtuer.tuerHoehe } : {}),
      };
      const sofort = drachenRaumBildSofort(obj.aussehen, opt);
      if (sofort) bitmap = sofort;
      else drachenRaumBild(obj.aussehen, opt).then(fertig, () => {});
    }
    return () => {
      aktuell = false;
    };
  });

  // Laufende Bewegung der Papierfigur (nicht bei Porträt und Boxtür, nicht bei reduzierter Bewegung oder zu langsamem
  // Zeichnen)
  const bewegt = $derived(o.art === 'drache' && !o.portraet && !o.boxtuer && !bewegungReduziert() && !zuLangsam);
  $effect(() => {
    const obj = o;
    if (!bewegt || obj.art !== 'drache') {
      bewegung = null;
      return;
    }
    const opt = { massstab: obj.massstab, pose: obj.pose, dichte };
    const sofort = drachenBewegungSofort(obj.aussehen, opt);
    bewegung = sofort ?? null;
    if (sofort) return;
    let aktuell = true;
    drachenBewegung(obj.aussehen, opt).then((b) => {
      if (aktuell) bewegung = b;
    }, () => {});
    return () => {
      aktuell = false;
    };
  });

  /** Bilder je Sekunde: Papierteile ruckeln nicht sichtbar, und acht Drachen bleiben leicht. */
  const TAKT = 30;
  $effect(() => {
    const b = bewegung, c = leinwand;
    const ctx = c?.getContext('2d');
    if (!b || !ctx) return;
    // jeder Drache hat seinen eigenen Atem: Versatz aus der Kennung
    const versatz = stabilerWert(o.id) * 60;
    let naechstes = 0, rahmen = 0;
    const bild = (jetzt: number): void => {
      rahmen = requestAnimationFrame(bild);
      bildGezeigt(jetzt);
      if (jetzt < naechstes) return;
      naechstes = jetzt + 1000 / TAKT - 2;
      b.zeichne(ctx, jetzt / 1000 + versatz);
    };
    b.zeichne(ctx, performance.now() / 1000 + versatz);
    rahmen = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(rahmen);
  });

  const spiegeln = $derived(o.spiegeln === true);
  const rahmen = $derived.by((): Rechteck | null => {
    if (!bitmap) return null;
    if (o.art === 'drache' && o.portraet) {
      return { x0: o.x - bitmap.breite / 2, y0: o.y - bitmap.hoehe, x1: o.x + bitmap.breite / 2, y1: o.y };
    }
    if (o.art === 'drache' && o.boxtuer && bitmap.tuerkante) {
      // Senkrecht sitzt die Türkante auf der Kante der Halbtür. Waagrecht steht der Hals auf dem Anker, beim Fressen
      // (echte Pose) das Auge über dem Trog. Platzhalter dösend: tiefer hinter die Tür, nur der Kopf liegt oben auf.
      const echt = bitmap.halsBreite !== null;
      const [tx, ty] = bitmap.tuerkante;
      // Futterpose: Die Schnauzenspitze liegt am Anker im Trog (zwischen hinterem Trog und vorderem Rand). Darf der Kopf
      // dafür nicht so tief, bleibt die Türkante auf der Kante der Halbtür – sonst endete der Hals sichtbar über der Tür.
      const ziel = o.boxtuer.schnauze;
      if (o.boxtuer.variante === 'fressen' && echt && bitmap.schnauze && ziel) {
        const r = drachenRahmen(ziel[0], ziel[1], bitmap.breite, bitmap.hoehe, bitmap.schnauze, spiegeln);
        // Das Auge bleibt über dem Trogrand (kleine Köpfe von Jungtieren verschwänden sonst dahinter)
        const augeOben = bitmap.auge ? o.boxtuer.kante - 6 - bitmap.auge[1] : r.y0;
        const y0 = Math.max(Math.min(r.y0, augeOben), o.boxtuer.kante - ty);
        return { ...r, y0, y1: y0 + bitmap.hoehe };
      }
      const bx = o.boxtuer.variante === 'fressen' && echt && bitmap.auge ? bitmap.auge[0] : tx;
      const by = o.boxtuer.variante === 'doesen' && !echt ? ty - bitmap.hoehe * 0.42 : ty;
      return drachenRahmen(o.x, o.y, bitmap.breite, bitmap.hoehe, [bx, by], spiegeln);
    }
    const bx = o.art !== 'drache' ? bitmap.boden[0]
      : o.ausrichten === 'mitte' ? bitmap.mitteX
        : o.ausrichten === 'auge' && bitmap.auge ? bitmap.auge[0] : bitmap.boden[0];
    const r = drachenRahmen(o.x, o.y, bitmap.breite, bitmap.hoehe, [bx, bitmap.boden[1]], spiegeln);
    return o.art === 'drache' ? inGrenzen(r, o.grenzen) : r;
  });

  /** Schatten-Ebenen: Kontaktschatten unter der Auflage, optional Schlagschatten (nicht beim Porträt und an der Boxtür). */
  const schatten = $derived(bitmap && rahmen && !(o.art === 'drache' && (o.portraet || o.boxtuer)) ? figurSchatten(o.schatten, rahmen, bitmap, spiegeln) : []);

  /** Boxtür: Ausschnitt (CSS clip-path), der den Hals unter der Türkante verbirgt. */
  const ausschnitt = $derived.by(() => {
    if (!bitmap || !rahmen || o.art !== 'drache' || !o.boxtuer || !bitmap.tuerkante) return undefined;
    const tkX = rahmen.x0 + (spiegeln ? bitmap.breite - bitmap.tuerkante[0] : bitmap.tuerkante[0]);
    return tuerAusschnitt(rahmen, o.boxtuer, tkX, bitmap.halsBreite);
  });

  $effect(() => {
    onlage(o.id, rahmen && bitmap ? { rahmen, maske: bitmap.maske, gespiegelt: spiegeln, umfang: umfangMitSchatten(rahmen, schatten) } : null);
  });
  $effect(() => () => onlage(o.id, null));

</script>

{#if bitmap && rahmen}
  <SchattenEbenen lagen={schatten} z={schattenEbene(objektZ(o))} maske={bitmap.url} />
  <div
    class="objekt figur {o.art}"
    class:aktiv
    data-id={o.id}
    style:left="{rahmen.x0}px"
    style:top="{rahmen.y0}px"
    style:width="{bitmap.breite}px"
    style:height="{bitmap.hoehe}px"
    style:z-index={objektEbene(objektZ(o))}
    style:clip-path={ausschnitt}
    data-boxtuer={o.art === 'drache' && o.boxtuer ? (bitmap.halsBreite !== null ? 'pose' : 'platzhalter') : undefined}
  >
    <div class="spiegel" class:gespiegelt={spiegeln}>
      {#if bewegung}
        <canvas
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
  /* Zeichenbereich der Bewegung: größer als das Standbild, an dessen Bodenpunkt ausgerichtet */
  .objekt .spiegel canvas.bewegt {
    position: absolute;
    max-width: none;
  }
  /* Farbangleichung und Hervorhebung (Taste H) wie beim Standbild (img.bild in stil/spiel.css) */
  :global(.raumbuehne) .objekt.figur.drache:not(.aktiv) canvas.bewegt {
    filter: saturate(0.9) sepia(0.12) contrast(0.95) brightness(0.97);
  }
  :global(.raumbuehne.alle-zeigen) .objekt.figur.drache:not(.aktiv) canvas.bewegt {
    filter: drop-shadow(0 0 1px #bde) drop-shadow(0 0 3px #6af) drop-shadow(0 0 6px rgb(90 160 255 / 0.7));
  }
</style>
