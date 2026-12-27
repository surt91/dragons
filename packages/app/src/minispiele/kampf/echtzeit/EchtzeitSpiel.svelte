<!--
  Laufender Echtzeit-Kampf (ADR 0061, Prototyp): Der Kern rechnet in festen Schritten, `ablauf.ts` führt sie der Spielzeit
  nach, gezeichnet wird auf der Bühne des rundenweisen Kampfs (`zeichnen.ts`). Pfeiltasten oder WASD geben die Kommandos,
  die Knöpfe darunter liegen wie die Pfeiltasten. Ein Kommando wirkt beim Drücken, nicht beim Loslassen.

  Haken: `data-phase` (vorlauf, kampf, ende), `data-lp-eigen`, `data-lp-gegner`, `data-haltung-gegner`, `data-angriff-gegner`, `data-kommando`.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { KAMPF_ECHTZEIT, KOMMANDO, KOMMANDOS, type Kommando, echtzeitkampf as ek } from '@drachen/kern';
  import Piktogramm from '../../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert } from '../../../lib/einstellungen.svelte.ts';
  import type { BildId } from '../../../raeume/typen.ts';
  import Spielbuehne from '../../Spielbuehne.svelte';
  import { Spielschleife, canvasAnpassen } from '../../spielschleife.svelte.ts';
  import type { Kampfpaar } from '../figur.ts';
  import type { KampfGegner } from '../gegner.ts';
  import { KAMPF_BREITE, KAMPF_HOEHE, OHNE_FIGUR_ABSTAND, zeichneKampf } from '../zeichnen.ts';
  import { ECHTZEIT_BILD, type EchtzeitAblauf, anlaufRing, augeRest, getaeuscht, beginne, druecke, figurBild, weiter } from './ablauf.ts';

  interface Props {
    aufgabe: ek.Echtzeitaufgabe;
    drache: string;
    gegner: KampfGegner;
    paar: Kampfpaar | null;
    kulisseBild: BildId | null;
    /** Faktor auf die Uhr des Kampfs. */
    tempo: number;
    /** Ringe über den Angreifern zeigen. */
    ringe: boolean;
    /** Führungsgüte eines Piloten, der statt des Spielers kämpft (Prüfläufe). */
    selbstlauf?: number;
    haltBei?: number;
    onfertig: (ergebnis: EchtzeitAblauf) => void;
  }

  let { aufgabe, drache, gegner, paar, kulisseBild, tempo, ringe, selbstlauf, haltBei, onfertig }: Props = $props();

  const HZ = KAMPF_ECHTZEIT.schritteJeSekunde;
  const TASTEN: Readonly<Record<string, ek.Spielereingabe>> = {
    ' ': 'ruhigesAuge',
    arrowright: 'vorstoss', d: 'vorstoss', arrowup: 'odem', w: 'odem', arrowleft: 'ausweichen', a: 'ausweichen', arrowdown: 'abwehr', s: 'abwehr',
  };
  const KNOPF: Readonly<Record<Kommando, { readonly pfeil: string; readonly taste: string; readonly gegen: string }>> = {
    odem: { pfeil: 'pfeilHoch', taste: 'W', gegen: 'Angriff' },
    ausweichen: { pfeil: 'pfeilLinks', taste: 'A', gegen: 'gegen Vorstoß' },
    vorstoss: { pfeil: 'pfeilRechts', taste: 'D', gegen: 'Angriff' },
    abwehr: { pfeil: 'pfeilRunter', taste: 'S', gegen: 'gegen Odem' },
  };

  const mitAuge = $derived(aufgabe.eigen.auge > 0);
  const komma = (x: number): string => x.toFixed(1).replace('.', ',');

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ab = $state.raw<EchtzeitAblauf>(untrack(() => beginne(aufgabe)));
  const auge = $derived(augeRest(ab));
  let phase = $state<'vorlauf' | 'kampf' | 'ende'>('vorlauf');
  let countdown = $state(3);
  let endeAb = 0;
  const pilot = untrack(() => ek.gegnerPilot(aufgabe));
  const selbst = untrack(() => (selbstlauf === undefined ? null : ek.erzeugeEchtzeitpilot(aufgabe, 'eigen', selbstlauf, aufgabe.seed)));
  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });

  const bericht = $derived.by((): string => {
    if (phase === 'vorlauf') return 'Schau auf den Gegner: Duckt er sich, weich aus. Holt er Luft, wehr ab.';
    if (getaeuscht(ab)) return `${gegner.name} ist auf deine Finte hereingefallen: Jetzt angreifen!`;
    const t = ab.letzter;
    if (!t) return 'Der Kampf läuft.';
    const wer = t.angreifer === 'eigen' ? drache : gegner.name;
    const ziel = t.angreifer === 'eigen' ? gegner.name : drache;
    const angriff = KOMMANDO[t.kommando].name;
    switch (t.antwort) {
      case 'gekontert': return `${ziel} kontert ${angriff} von ${wer}: nur −${t.schaden}. ${wer} ist kurz offen.`;
      case 'falsch': return `${ziel} wählt die falsche Abwehr gegen ${angriff}: −${t.schaden}.`;
      case 'offen': return `${angriff} von ${wer} trifft: −${t.schaden}.`;
      default: return t.antwort satisfies never;
    }
  });

  function bild(spielzeit: number): void {
    const t = spielzeit - ECHTZEIT_BILD.vorlauf;
    if (t < 0) countdown = Math.max(1, Math.ceil(-t / (ECHTZEIT_BILD.vorlauf / 3)));
    else if (phase !== 'ende') {
      phase = 'kampf';
      ab = weiter(aufgabe, ab, t, tempo, pilot, selbst);
      if (ab.zustand.sieger !== null) {
        phase = 'ende';
        endeAb = spielzeit;
      }
    } else if (spielzeit - endeAb >= ECHTZEIT_BILD.ende && !schleife.beendet) {
      schleife.beenden();
      onfertig(ab);
    }
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) zeichne(ctx, canvasAnpassen(canvas, KAMPF_BREITE), spielzeit);
  }

  function zeichne(ctx: CanvasRenderingContext2D, massstab: number, spielzeit: number): void {
    const seite = (s: ek.Kampfseite) => {
      const f = figurBild(ab, s, spielzeit, spielzeit - endeAb);
      const g = ab.getroffen[s];
      return {
        figur: paar?.[s] ?? null, wunsch: f.wunsch, t: f.t, baender: [], verloren: 0, abriss: null, ohneBaender: true,
        schaden: g ? {
          wert: g.schaden, streif: g.antwort === 'gekontert', t: phase === 'ende' ? spielzeit - endeAb : (ab.zustand.schritt + ab.rest - g.schritt) / HZ,
          ...(g.antwort === 'gekontert' ? { wort: 'Gekontert' } : {}),
        } : null,
        keucht: ab.zustand[s].kraft < KAMPF_ECHTZEIT.kosten.vorstoss, anlauf: ringe ? anlaufRing(ab, s) : null, getaeuscht: s === 'gegner' && getaeuscht(ab),
      };
    };
    zeichneKampf(ctx, massstab, {
      ringDeko: null, zeit: spielzeit, bewegung: !bewegungReduziert(), richter: null, kulisseBild, tafel: null,
      abstand: paar?.abstand ?? OHNE_FIGUR_ABSTAND, versatz: paar?.versatz ?? 0, eigen: seite('eigen'), gegner: seite('gegner'),
    });
  }

  function befehl(k: ek.Spielereingabe): void {
    if (phase !== 'kampf' || schleife.pausiert || selbst) return;
    ab = druecke(ab, k);
  }

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    const k = TASTEN[e.key.toLowerCase()];
    if (!k) return;
    e.preventDefault();
    if (gedrueckt && !e.repeat) befehl(k);
  }
</script>

{#snippet leiste(seite: ek.Kampfseite, name: string)}
  {@const s = ab.zustand[seite]}
  {@const max = aufgabe[seite].werte}
  {@const mut = Math.round(100 * (ek.aufbaeumen(aufgabe[seite], s.lp) - 1))}
  <div class="partei {seite}">
    <strong>{name}</strong>
    <span class="balken lp" role="progressbar" aria-label="{name}: Lebenspunkte" aria-valuenow={s.lp} aria-valuemin={0} aria-valuemax={max.lp}>
      <span class:niedrig={s.lp <= 0.3 * max.lp} style:width="{100 * s.lp / max.lp}%"></span>
    </span>
    <span class="ziffern klein">{s.lp} / {max.lp} LP</span>
    <span class="kraftzeile" title="Kraft">
      <Piktogramm name="blitz" />
      <!-- Der Strich zeigt, ab wann ein Angriff geht -->
      <span class="balken kraft" class:knapp={s.kraft < KAMPF_ECHTZEIT.kosten.vorstoss}>
        <span style:width="{100 * s.kraft / max.kraft}%"></span>
        <i style:left="{100 * KAMPF_ECHTZEIT.kosten.vorstoss / max.kraft}%"></i>
      </span>
      {#if mut !== 0 && s.lp > 0}
        <span class="klein mut" data-mut={mut} title="Mut: Bei wenig Lebenspunkten füllt sich die Kraft {mut > 0 ? 'schneller' : 'langsamer'}">
          {mut > 0 ? 'bäumt sich auf' : 'verzagt'} {mut > 0 ? '+' : '−'}{Math.abs(mut)} %
        </span>
      {/if}
    </span>
  </div>
{/snippet}

<Spielbuehne
  {schleife}
  minispiel="kampf"
  beschreibung="Echtzeit-Kampf gegen {gegner.name}. Pfeil rechts oder D Vorstoß, Pfeil hoch oder W Odem, Pfeil links oder A Ausweichen, Pfeil runter oder S Abwehr, eine Abwehr früh im eigenen Angriff macht daraus eine Finte{mitAuge ? ', Leertaste Ruhiges Auge' : ''}, Escape pausiert."
  bild="Kampfring: links {drache}, rechts {gegner.name}."
  ansage={phase === 'ende' ? bericht : ''}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-pfeil)"
  format={{ breite: KAMPF_BREITE, hoehe: KAMPF_HOEHE }}
  ontaste={taste}
  data-phase={phase}
  data-finte-gegner={anlaufRing(ab, 'gegner')?.finte ?? undefined}
  data-getaeuscht={getaeuscht(ab) ? '' : undefined}
  data-haltung-eigen={ab.zustand.eigen.haltung.art}
  data-lp-eigen={ab.zustand.eigen.lp}
  data-lp-gegner={ab.zustand.gegner.lp}
  data-haltung-gegner={ab.zustand.gegner.haltung.art}
  data-angriff-gegner={ab.zustand.gegner.haltung.art === 'anlauf' ? ab.zustand.gegner.haltung.kommando : undefined}
>
  {#snippet oben(pause)}
    <div class="kopf">
      {@render leiste('eigen', drache)}
      {@render pause()}
      {@render leiste('gegner', gegner.name)}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    {#if phase === 'vorlauf'}<p class="countdown ziffern" aria-hidden="true">{countdown}</p>{/if}
    {#if auge > 0 && phase === 'kampf'}
      <div class="auge-schleier"></div>
      <p class="auge-marke" data-auge><Piktogramm name="auge" /> Ruhiges Auge <span class="ziffern">{komma(auge)} s</span></p>
    {/if}
  {/snippet}

  {#snippet unten()}
    <p class="bericht" data-bericht>{bericht}</p>
    <div class="kreuz" role="group" aria-label="Kommandos">
      {#each KOMMANDOS as k (k)}
        {@const abbruch = ek.istAbbruch(ab.zustand, 'eigen', k)}
        {@const zuWenig = !abbruch && ab.zustand.eigen.kraft < KAMPF_ECHTZEIT.kosten[k]}
        <!-- Drücken zählt sofort; `click` ohne Zeiger (detail 0) kommt von der Tastatur auf dem Knopf -->
        <button
          type="button" class="knopf leise" style:grid-area={k} class:blass={zuWenig} data-kommando={k}
          onpointerdown={(e) => { e.preventDefault(); befehl(k); }}
          onclick={(e) => { if (e.detail === 0) befehl(k); }}
        >
          <span><Piktogramm name={KNOPF[k].pfeil} /> {KNOPF[k].taste} · <strong>{KOMMANDO[k].name}</strong></span>
          <span class="klein">{abbruch ? 'antäuschen' : zuWenig ? (ek.istAngriff(k) ? 'zu wenig Kraft' : 'wirkt halb') : KNOPF[k].gegen}</span>
        </button>
      {/each}
      {#if mitAuge}
        {@const uebrig = ab.zustand.eigen.augeUebrig > 0}
        <button
          type="button" class="knopf leise" style:grid-area="auge" class:blass={!uebrig} data-ruhiges-auge
          onpointerdown={(e) => { e.preventDefault(); befehl('ruhigesAuge'); }}
          onclick={(e) => { if (e.detail === 0) befehl('ruhigesAuge'); }}
        >
          <span><Piktogramm name="auge" /> <strong>Ruhiges Auge</strong></span>
          <span class="klein">{auge > 0 ? 'wirkt' : uebrig ? 'Leertaste · einmal' : 'verbraucht'}</span>
        </button>
      {/if}
    </div>
  {/snippet}
</Spielbuehne>

<style>
  .kopf {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: var(--a4);
    align-items: center;
  }
  .partei {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.15rem var(--a2);
    align-items: center;
  }
  .partei strong,
  .kraftzeile {
    grid-column: 1 / -1;
  }
  .partei.gegner strong {
    text-align: right;
  }
  .balken {
    position: relative;
    display: block;
    height: 0.9rem;
    border: 1px solid var(--tinte);
    border-radius: 999px;
    background: rgb(90 62 30 / 0.16);
    overflow: hidden;
  }
  .balken > span {
    display: block;
    height: 100%;
    background: var(--rote-tinte);
  }
  .balken.lp > span {
    transition: width 0.2s ease-out;
  }
  .balken > span.niedrig {
    background: var(--fehler);
  }
  .kraftzeile {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--a1);
    align-items: center;
  }
  .balken.kraft {
    height: 0.65rem;
  }
  .balken.kraft > span {
    background: var(--moos);
  }
  .balken.kraft.knapp > span {
    opacity: 0.5;
  }
  .balken.kraft i {
    position: absolute;
    inset-block: 0;
    width: 2px;
    background: var(--tinte);
  }
  .countdown {
    position: absolute;
    inset: 0;
    margin: auto;
    height: fit-content;
    max-width: none;
    text-align: center;
    font-size: 6rem;
    color: var(--papier-hell);
    text-shadow: 0 0 12px var(--tinte), 0 0 4px var(--tinte);
    pointer-events: none;
  }
  .mut {
    font-weight: 600;
  }
  /* Ruhiges Auge: Der Rand dunkelt ab, der Blick liegt auf den Drachen */
  .auge-schleier {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at 50% 65%, transparent 45%, rgb(30 40 60 / 0.55));
    pointer-events: none;
  }
  .auge-marke {
    position: absolute;
    top: var(--a2);
    left: 50%;
    transform: translateX(-50%);
    margin: 0;
    max-width: none;
    padding: 0 var(--a3);
    border-radius: var(--rund-klein);
    background: var(--papier-hell);
    white-space: nowrap;
    pointer-events: none;
  }
  .bericht {
    margin: 0;
    max-width: none;
    min-height: 1.5em;
    text-align: center;
  }
  .kreuz {
    display: grid;
    grid-template-areas: '. odem auge' 'ausweichen abwehr vorstoss';
    grid-template-columns: repeat(3, minmax(0, 13rem));
    gap: var(--a1);
    justify-content: center;
  }
  .kreuz button {
    display: grid;
    justify-items: center;
    gap: 0;
    width: 100%;
    min-height: 0;
    padding: 0 var(--a1);
    line-height: 1.15;
    white-space: normal;
    touch-action: manipulation;
  }
  .kreuz button.blass {
    opacity: 0.55;
  }
</style>
