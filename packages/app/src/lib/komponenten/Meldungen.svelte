<!--
  Meldungen: Rückmeldungen zu Aktionen (Erfolg, Hinweis, Fehler). Fehler werden als „alert“
  vorgelesen und bleiben, bis sie geschlossen werden. Die Zettel stehen in der Ecke, in der sie nichts Bedienbares
  verdecken (meldungsplatz.ts); Klicks gehen trotzdem durch sie hindurch, nur das Kreuz fängt sie. Im selben Stapel
  steht der Grafikhinweis, solange Drachenbilder nicht gemalt werden können. Füllt eine Spielbühne den Bildschirm, warten
  alle Zettel bis nach dem Lauf (`spiel.meldungenWarten`): Dort gibt es keine Ecke, in der sie nichts verdecken.
-->
<script lang="ts">
  import Grafikhinweis from './Grafikhinweis.svelte';
  import Piktogramm from './Piktogramm.svelte';
  import { grafik } from '../grafik.ts';
  import { spiel } from '../spiel.svelte.ts';
  import { type Ecke, type Kasten, ERSTE_ECKE, waehleEcke } from './meldungsplatz.ts';

  /** Was angeklickt werden kann: Bedienelemente und die Hotspots der Bühne (Objekte und Flächen `data-bedienbar`, Schilder `data-hotspot`) */
  const BEDIENBAR = 'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [data-bedienbar], [data-hotspot]';

  let stapel = $state<HTMLElement | null>(null);
  let ecke = $state<Ecke>(ERSTE_ECKE);

  const kasten = (r: DOMRect): Kasten => ({ links: r.left, oben: r.top, rechts: r.right, unten: r.bottom });

  /**
   * Ob ein Bedienelement im Fenster zu sehen ist (Mitte oder eine Ecke obenauf): Was aus dem Scrollbereich gerollt ist
   * oder unter der Abdeckung einer Buchseite liegt, verdeckt der Zettel nicht.
   */
  function obenauf(b: Element, r: DOMRect): boolean {
    const punkte: [number, number][] = [[(r.left + r.right) / 2, (r.top + r.bottom) / 2], [r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]];
    return punkte.some(([x, y]) => {
      const t = document.elementFromPoint(x, y);
      return t !== null && (t === b || b.contains(t));
    });
  }

  /** Ecke neu wählen: Ist ein Fenster offen, zählt nur, was darin und in der Leiste bedienbar ist (der Raum ruht). */
  function platzieren(): void {
    const el = stapel;
    if (!el) return;
    const fenster = [...document.querySelectorAll('[data-fensterschicht] [role="dialog"]')];
    const wurzeln: ParentNode[] = fenster.length ? [...fenster, ...document.querySelectorAll('[data-leiste]')] : [document];
    const bedienbar: Kasten[] = [];
    for (const w of wurzeln) {
      for (const b of w.querySelectorAll(BEDIENBAR)) {
        if (el.contains(b) || !b.checkVisibility({ visibilityProperty: true })) continue;
        for (const r of b.getClientRects()) if (r.width > 0 && r.height > 0 && (!fenster.length || obenauf(b, r))) bedienbar.push(kasten(r));
      }
    }
    const r = el.getBoundingClientRect();
    // Abstände aus dem Stil (--meldung-rand, --meldung-unten), damit Rechnung und Lage dieselben sind
    const stil = getComputedStyle(el);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const laenge = (name: string): number => {
      const v = stil.getPropertyValue(name).trim();
      return v.endsWith('rem') ? parseFloat(v) * rem : parseFloat(v);
    };
    const lage = { breite: innerWidth, hoehe: innerHeight, rand: laenge('--meldung-rand'), randUnten: laenge('--meldung-unten'), w: r.width, h: r.height };
    ecke = waehleEcke(lage, bedienbar, fenster.map((f) => kasten(f.getBoundingClientRect())), ecke);
  }

  // Solange Zettel stehen, regelmäßig nachsehen: Fenster gehen auf und zu, Räume wechseln, die Sicht ändert sich
  $effect(() => {
    if (spiel.meldungenWarten || (!spiel.meldungen.length && grafik.zustand !== 'fehlt')) {
      ecke = ERSTE_ECKE;
      return;
    }
    const takt = setInterval(platzieren, 400);
    requestAnimationFrame(platzieren);
    return () => clearInterval(takt);
  });
</script>

<div class="meldungen" class:oben={ecke.startsWith('oben')} class:links={ecke.endsWith('links')} aria-live="polite" data-meldungen={ecke} bind:this={stapel}>
  {#if !spiel.meldungenWarten}
    {#each spiel.meldungen as m (m.id)}
      <div class="meldung {m.art}" role={m.art === 'fehler' ? 'alert' : 'status'}>
        <Piktogramm name={m.art === 'fehler' ? 'warnung' : m.art === 'erfolg' ? 'haken' : 'info'} />
        <p>
          {#if m.art === 'fehler'}<strong>Das geht gerade nicht.</strong>{/if}
          {m.text}
        </p>
        <button type="button" class="schliessen tippflaeche" onclick={() => spiel.entferneMeldung(m.id)} aria-label="Meldung schließen">
          <Piktogramm name="kreuz" />
        </button>
      </div>
    {/each}
    <Grafikhinweis />
  {/if}
</div>

<style>
  .meldungen {
    /* Abstand zum Rand und, unten, über der Leiste („Weiter“ bleibt frei); Platzwahl liest dieselben Werte */
    --meldung-rand: var(--a4);
    --meldung-unten: 5.5rem;
    position: fixed;
    right: var(--meldung-rand);
    bottom: var(--meldung-unten);
    z-index: 20;
    display: grid;
    gap: var(--a2);
    width: min(26rem, calc(100vw - 2rem));
    /* Klicks gehen durch die Zettel hindurch, nur das Kreuz zum Schließen fängt sie (falls doch einmal keine Ecke
       frei ist) */
    pointer-events: none;
  }
  /* andere Ecken (meldungsplatz.ts), wenn unten rechts etwas Bedienbares liegt */
  .meldungen.oben {
    top: var(--meldung-rand);
    bottom: auto;
  }
  .meldungen.links {
    left: var(--meldung-rand);
    right: auto;
  }
  /* Meldung: Notizzettel am Rand, links eine Tintenlinie in der Farbe der Art (Farbe trägt nie allein: Zeichen und
     bei Fehlern der fette Satz „Das geht gerade nicht.“) */
  .meldung {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--a3);
    align-items: start;
    padding: var(--a3) var(--a3) var(--a3) var(--a4);
    border-radius: 0;
    background: var(--papier-hell) var(--koernung);
    border: 0;
    border-left: 4px double var(--see);
    box-shadow: 0 1px 2px rgb(40 25 10 / 0.45), 0 6px 14px rgb(40 25 10 / 0.3);
    transform: rotate(-0.4deg);
    animation: meldung-ein 0.18s ease-out both;
  }
  @keyframes meldung-ein {
    from { opacity: 0; transform: translateY(8px) rotate(-0.4deg); }
    to { opacity: 1; transform: rotate(-0.4deg); }
  }
  :global([data-bewegung='wenig']) .meldung {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .meldung { animation: none; }
  }
  .meldung p {
    margin: 0;
  }
  .meldung > :global(svg) {
    color: var(--see);
    margin-top: 0.2rem;
  }
  .meldung.fehler {
    border-left-color: var(--fehler);
    background-color: #fbefe6;
  }
  .meldung.fehler > :global(svg) {
    color: var(--fehler);
  }
  .meldung.erfolg {
    border-left-color: var(--moos);
  }
  .meldung.erfolg > :global(svg) {
    color: var(--moos);
  }
  .schliessen {
    pointer-events: auto;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 50%;
    background: transparent;
    box-shadow: inset 0 0 0 1.5px rgb(42 31 22 / 0.5);
    cursor: var(--zeiger-benutzen);
  }
  .schliessen:hover {
    box-shadow: inset 0 0 0 1.5px var(--rote-tinte);
    color: var(--rote-tinte);
  }
  /* Smartphone quer (ADR 0066) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .meldungen {
      --meldung-rand: calc(var(--spalte-stand) + 0.4rem);
      /* über den Fußknöpfen der Fenster */
      --meldung-unten: 3.4rem;
      z-index: 40;
      width: min(20rem, 46vw);
      font-size: 0.93rem;
      line-height: 1.25;
    }
    .meldungen.oben {
      top: 0.4rem;
    }
    .meldung {
      gap: var(--a2);
      padding: 0.35rem 0.5rem 0.35rem 0.7rem;
    }
  }
</style>
