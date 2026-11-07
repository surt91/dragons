<!--
  Figur auf der Bühne: Drache (Pose, Maßstab oder Porträt) bzw. Ei aus dem Renderer, mit Bodenpunkt auf dem Anker.
  In der Boxtür-Pose sitzt die Türkante des Bildes (bzw. beim Fressen das Auge) auf dem Anker; was vom Hals unter der
  Türkante liegt, schneidet die Bühne weg (die Halbtür steht davor).
  Meldet Rahmen und Alphamaske für den Treffertest an die Bühne (`onlage`). Leichtes Atmen per CSS.
-->
<script lang="ts">
  import { type RaumBitmap, drachenRaumBild, drachenRaumBildSofort, eiRaumBild, eiRaumBildSofort } from '../lib/drachenbilder.ts';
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

  const atmen = $derived(o.art === 'drache' && !o.portraet && o.pose !== 'fliegend' && o.pose !== 'laufend');
  const atemDauer = $derived(o.art === 'drache' && o.pose === 'schlafend' ? 5.2 : 3.6);
  const verzug = $derived(-stabilerWert(o.id) * 4);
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
      <img
        class="bild"
        class:atmen
        src={bitmap.url}
        alt=""
        draggable="false"
        width={bitmap.breite}
        height={bitmap.hoehe}
        style:transform-origin="{(bitmap.tuerkante ?? bitmap.boden)[0]}px {(bitmap.tuerkante ?? bitmap.boden)[1]}px"
        style:--atem-dauer="{atemDauer}s"
        style:--atem-verzug="{verzug}s"
      />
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
  .atmen {
    animation: atmen var(--atem-dauer, 3.6s) ease-in-out var(--atem-verzug, 0s) infinite;
  }
  @keyframes atmen {
    0%,
    100% {
      transform: scale(1, 1);
    }
    50% {
      transform: scale(1.006, 1.022);
    }
  }
</style>
