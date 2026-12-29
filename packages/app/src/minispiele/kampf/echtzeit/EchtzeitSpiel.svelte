<!--
  Laufender K.-o.-Kampf in Echtzeit (ADR 0061): Der Kern rechnet in festen Schritten, `ablauf.ts` führt sie der Spielzeit
  nach, gezeichnet wird auf der Bühne des Bänderkampfs (`zeichnen.ts`). Pfeiltasten oder WASD geben die Kommandos, die
  Knöpfe liegen wie die Tasten. Ein Kommando wirkt beim Drücken, nicht beim Loslassen. Im Zweispieler-Kampf führt WASD den
  linken und die Pfeiltasten den rechten Drachen; „vor“ ist für beide zum Gegner hin.

  Haken: `data-phase` (vorlauf, kampf, ende), `data-lp-eigen`, `data-lp-gegner`, `data-haltung-eigen`, `data-haltung-gegner`,
  `data-angriff-gegner`, `data-finte-gegner`, `data-getaeuscht`; an den Knöpfen `data-kommando` in `data-kreuz` (eigen, gegner).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { KAMPF_ECHTZEIT, KOMMANDO, KOMMANDOS, type Kommando, echtzeitkampf as ek, kampfdauer, rundeErgebnis } from '@drachen/kern';
  import Piktogramm from '../../../lib/komponenten/Piktogramm.svelte';
  import { bewegungReduziert, einstellungen } from '../../../lib/einstellungen.svelte.ts';
  import { KAMPFTEMPO } from '../../../lib/kampftempo.ts';
  import { klang } from '../../../lib/klang.ts';
  import type { BildId } from '../../../raeume/typen.ts';
  import { ausstieg } from '../../ausstieg.svelte.ts';
  import type { RichterBild } from '../../richterpult.ts';
  import { bedientPerFinger } from '../../../lib/geraet.ts';
  import { RICHTUNGEN, type Richtung } from '../../knueppel.ts';
  import { fuellstand } from '../../balken.ts';
  import Spielbuehne from '../../Spielbuehne.svelte';
  import SteuerknueppelBild from '../../Steuerknueppel.svelte';
  import { Steuerknueppel } from '../../steuerknueppel.svelte.ts';
  import { Spielflaeche, Spielschleife } from '../../spielschleife.svelte.ts';
  import type { MinispielErgebnis, Testmodus } from '../../typen.ts';
  import { TEST_P } from '../ablauf.ts';
  import Coachbild from '../Coachbild.svelte';
  import type { Kampfcoach } from '../coach.ts';
  import type { Kampfpaar } from '../figur.ts';
  import type { KampfGegner } from '../gegner.ts';
  import { KAMPFAUSGANG, endTafel } from '../texte.ts';
  import { KAMPF_BREITE, KAMPF_HOEHE, OHNE_FIGUR_ABSTAND, RING_DEKO_KO, zeichneKampf } from '../zeichnen.ts';
  import { ECHTZEIT_BILD, type EchtzeitAblauf, type Fuehrung, anlaufRing, augeRest, getaeuscht, beginne, druecke, figurBild, klaenge, weiter } from './ablauf.ts';

  interface Props {
    aufgabe: ek.Echtzeitaufgabe;
    drache: string;
    gegner: KampfGegner;
    paar: Kampfpaar | null;
    /** Richter im Turnier (`null` bei einer Abenteuer-Probe). */
    richter: { readonly name: string; readonly bild: RichterBild | null } | null;
    kulisseBild: BildId | null;
    /** Der Coach führt, der Spieler schaut zu: keine Kommandos. */
    coach?: Kampfcoach | undefined;
    /** Ein Pilot kämpft statt der Spieler (Prüfungen, Bildschirmfotos). */
    testmodus?: Testmodus;
    haltBei?: number;
    onfertig: (ergebnis: MinispielErgebnis) => void;
  }

  let { aufgabe, drache, gegner, paar, richter, kulisseBild, coach, testmodus, haltBei, onfertig }: Props = $props();

  const HZ = KAMPF_ECHTZEIT.schritteJeSekunde;
  const zweispieler = untrack(() => !!aufgabe.zweispieler);
  const voll = ausstieg() !== null;

  /** Steuerkreuz eines Spielers: Beschriftung je Kommando und wo es liegt. */
  interface Kreuz {
    readonly seite: ek.Kampfseite;
    readonly knoepfe: Readonly<Record<Kommando, { readonly pfeil?: string; readonly taste?: string }>>;
    readonly gespiegelt: boolean;
  }
  const WASD = { odem: 'W', ausweichen: 'A', vorstoss: 'D', abwehr: 'S' } as const satisfies Readonly<Record<Kommando, string>>;
  const KREUZE: readonly Kreuz[] = zweispieler
    ? [
      { seite: 'eigen', gespiegelt: false, knoepfe: { odem: { taste: WASD.odem }, ausweichen: { taste: WASD.ausweichen }, vorstoss: { taste: WASD.vorstoss }, abwehr: { taste: WASD.abwehr } } },
      // Der rechte Drache schaut nach links: Sein Vorstoß geht nach links
      { seite: 'gegner', gespiegelt: true, knoepfe: { odem: { pfeil: 'pfeilHoch' }, ausweichen: { pfeil: 'pfeilRechts' }, vorstoss: { pfeil: 'pfeilLinks' }, abwehr: { pfeil: 'pfeilRunter' } } },
    ]
    : [{
      seite: 'eigen', gespiegelt: false, knoepfe: {
        odem: { pfeil: 'pfeilHoch', taste: WASD.odem }, ausweichen: { pfeil: 'pfeilLinks', taste: WASD.ausweichen },
        vorstoss: { pfeil: 'pfeilRechts', taste: WASD.vorstoss }, abwehr: { pfeil: 'pfeilRunter', taste: WASD.abwehr },
      },
    }];
  const PFEILTASTE: Readonly<Record<string, string>> = { arrowup: 'pfeilHoch', arrowdown: 'pfeilRunter', arrowleft: 'pfeilLinks', arrowright: 'pfeilRechts' };
  const GEGEN = { odem: 'Angriff', ausweichen: 'gegen Vorstoß', vorstoss: 'Angriff', abwehr: 'gegen Odem' } as const satisfies Readonly<Record<Kommando, string>>;

  const mitAuge = untrack(() => aufgabe.eigen.auge > 0);
  const komma = (x: number): string => x.toFixed(1).replace('.', ',');
  const ringDeko = $derived(richter ? RING_DEKO_KO[Math.abs(aufgabe.seed) % RING_DEKO_KO.length]! : null);

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ab = $state.raw<EchtzeitAblauf>(untrack(() => beginne(aufgabe)));
  const auge = $derived(augeRest(ab));
  let phase = $state<'vorlauf' | 'kampf' | 'ende'>('vorlauf');
  let countdown = $state(3);
  let endeAb = 0;
  const fuehrung = untrack((): Fuehrung => {
    // Im Zweispieler-Kampf gibt es nur Eingaben, wie sie ein Mensch hat: Der Prüflauf fintet dort nicht
    const pilot = (): ek.Echtzeitpilot => ek.gegnerPilot(zweispieler ? { ...aufgabe, gegner: { ...aufgabe.gegner, finte: 0 } } : aufgabe);
    const p = coach ? coach.p : testmodus ? TEST_P[testmodus] : null;
    return {
      eigen: p !== null ? ek.erzeugeEchtzeitpilot(aufgabe, 'eigen', p, aufgabe.seed) : null,
      gegner: zweispieler && !testmodus ? null : pilot(),
    };
  });
  const schleife = new Spielschleife(bild, { haltBei: untrack(() => haltBei) });
  const flaeche = new Spielflaeche(KAMPF_BREITE);

  const schluss = $derived.by((): string => {
    const s = ab.zustand.sieger;
    if (s === null) return '';
    return zweispieler && s !== 'keiner' ? `${s === 'eigen' ? drache : gegner.name} gewinnt durch K. o.!` : KAMPFAUSGANG.ko[s].ende;
  });
  const bericht = $derived.by((): string => {
    if (phase === 'ende') return schluss;
    if (phase === 'vorlauf') {
      if (coach) return `Gleich beginnt der Kampf gegen ${gegner.name}.`;
      return zweispieler
        ? `${drache} kämpft mit W, A, S und D, ${gegner.name} mit den Pfeiltasten.`
        : 'Schau auf den Gegner: Duckt er sich, weich aus. Holt er Luft, wehr ab.';
    }
    if (getaeuscht(ab, 'gegner')) return `${gegner.name} ist auf ${zweispieler || coach ? 'die' : 'deine'} Finte hereingefallen${coach ? '.' : ': Jetzt angreifen!'}`;
    if (getaeuscht(ab, 'eigen')) return `${drache} ist auf die Finte hereingefallen${coach ? '.' : ': Jetzt angreifen!'}`;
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

  function fertig(): void {
    schleife.beenden();
    const { zustand: z, zaehler: n } = ab;
    const w = ek.echtzeitWertung(aufgabe, z);
    onfertig({
      ausfuehrung: { eingaben: ab.zuege }, ergebnis: rundeErgebnis('kampf', w.eigen), assistenz: false, dauer: kampfdauer(z.schritt),
      teilwerte: {
        gegner: rundeErgebnis('kampf', w.gegner), sieg: z.sieger === 'eigen' ? 1 : z.sieger === 'gegner' ? -1 : 0, lpEigen: z.eigen.lp, lpGegner: z.gegner.lp,
        gekontert: n.gekontert, falsch: n.falsch, offen: n.offen, eigeneAngriffe: n.eigeneAngriffe, durchgekommen: n.durchgekommen,
        finten: n.finten, hereingefallen: n.hereingefallen, eigeneFinten: n.eigeneFinten, gelungen: n.gelungen,
      },
    });
  }

  function bild(spielzeit: number): void {
    const t = spielzeit - ECHTZEIT_BILD.vorlauf;
    if (t < 0) countdown = Math.max(1, Math.ceil(-t / (ECHTZEIT_BILD.vorlauf / 3)));
    else if (phase !== 'ende') {
      phase = 'kampf';
      const neu = weiter(aufgabe, ab, t, KAMPFTEMPO[einstellungen.kampftempo].faktor, fuehrung);
      for (const k of klaenge(ab, neu, zweispieler)) klang.spiele(k, einstellungen.ton);
      ab = neu;
      if (ab.zustand.sieger !== null) {
        phase = 'ende';
        endeAb = spielzeit;
      }
    } else if (spielzeit - endeAb >= ECHTZEIT_BILD.ende && !schleife.beendet) fertig();
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) zeichne(ctx, flaeche.massstab(canvas, phase === 'kampf' && !schleife.pausiert), spielzeit);
  }

  function zeichne(ctx: CanvasRenderingContext2D, massstab: number, spielzeit: number): void {
    const seite = (s: ek.Kampfseite) => {
      const f = figurBild(ab, s, spielzeit, spielzeit - endeAb);
      const g = ab.getroffen[s];
      return {
        figur: paar?.[s] ?? null, wunsch: f.wunsch, t: f.t, baender: [], verloren: 0, abriss: null, ohneBaender: true,
        schaden: g ? {
          wert: g.schaden, streif: g.antwort === 'gekontert', t: (ab.zustand.schritt + ab.rest - g.schritt) / HZ + (phase === 'ende' ? spielzeit - endeAb : 0),
          ...(g.antwort === 'gekontert' ? { wort: 'Gekontert' } : {}),
        } : null,
        keucht: ab.zustand[s].kraft < aufgabe[s].kosten.vorstoss, anlauf: anlaufRing(ab, s), getaeuscht: getaeuscht(ab, s),
      };
    };
    const { sieger } = ab.zustand;
    zeichneKampf(ctx, massstab, {
      ringDeko, zeit: spielzeit, bewegung: !bewegungReduziert(), richter, kulisseBild,
      tafel: phase === 'ende' && sieger ? { inhalt: endTafel(sieger, { eigen: drache, gegner: gegner.name }), t: spielzeit - endeAb, senken: Infinity } : null,
      abstand: paar?.abstand ?? OHNE_FIGUR_ABSTAND, versatz: paar?.versatz ?? 0, eigen: seite('eigen'), gegner: seite('gegner'),
    });
  }

  function befehl(k: ek.Spielereingabe, seite: ek.Kampfseite = 'eigen'): void {
    if (phase !== 'kampf' || schleife.pausiert || fuehrung[seite]) return;
    ab = druecke(ab, k, seite);
  }

  /** Kommandos am Steuerknüppel wie auf dem Steuerkreuz: „vor“ ist für beide zum Gegner hin. */
  const RICHTUNG = {
    eigen: { hoch: 'odem', rechts: 'vorstoss', runter: 'abwehr', links: 'ausweichen' },
    gegner: { hoch: 'odem', rechts: 'ausweichen', runter: 'abwehr', links: 'vorstoss' },
  } as const satisfies Record<ek.Kampfseite, Record<Richtung, Kommando>>;
  const PFEIL = { hoch: 'pfeilHoch', rechts: 'pfeilRechts', runter: 'pfeilRunter', links: 'pfeilLinks' } as const satisfies Record<Richtung, string>;
  const pfeilAmKnueppel = (seite: ek.Kampfseite, k: Kommando): string => PFEIL[RICHTUNGEN.find((r) => RICHTUNG[seite][r] === k)!];
  const perFinger = bedientPerFinger();
  /** Ein Knüppel je Spieler; zu zweit gehört jedem seine Hälfte des Bilds. */
  const knueppel = KREUZE.map(({ seite }) => ({
    seite,
    stand: new Steuerknueppel('kreuz', (r) => befehl(RICHTUNG[seite][r], seite)),
    namen: { hoch: KOMMANDO[RICHTUNG[seite].hoch].name, rechts: KOMMANDO[RICHTUNG[seite].rechts].name, runter: KOMMANDO[RICHTUNG[seite].runter].name, links: KOMMANDO[RICHTUNG[seite].links].name },
  }));

  function aufsetzen(e: PointerEvent & { currentTarget: HTMLCanvasElement }): void {
    if (e.pointerType !== 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    const haelfte = e.clientX < r.left + r.width / 2 ? 0 : 1;
    (knueppel[haelfte] ?? knueppel[0])?.stand.aufsetzen(e);
  }
  const abheben = (e?: PointerEvent): void => knueppel.forEach((k) => k.stand.loslassen(e));

  function taste(e: KeyboardEvent, gedrueckt: boolean): void {
    // Leertaste auf einem Knopf gehört dem Knopf
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
    const t = e.key.toLowerCase();
    if (t === ' ') {
      e.preventDefault();
      if (gedrueckt && !e.repeat && mitAuge) befehl('ruhigesAuge');
      return;
    }
    for (const { seite, knoepfe } of KREUZE) {
      const k = KOMMANDOS.find((x) => knoepfe[x].taste?.toLowerCase() === t || (knoepfe[x].pfeil !== undefined && knoepfe[x].pfeil === PFEILTASTE[t]));
      if (!k) continue;
      e.preventDefault();
      if (gedrueckt && !e.repeat) befehl(k, seite);
      return;
    }
  }
</script>

{#snippet leiste(seite: ek.Kampfseite, name: string)}
  {@const s = ab.zustand[seite]}
  {@const max = aufgabe[seite].werte}
  {@const mut = Math.round(100 * (ek.aufbaeumen(aufgabe[seite], s.lp) - 1))}
  <div class="partei {seite}">
    <strong title={name}>{name}</strong>
    <span class="balken lp" role="progressbar" aria-label="{name}: Lebenspunkte" aria-valuenow={s.lp} aria-valuemin={0} aria-valuemax={max.lp}>
      <span class:niedrig={s.lp <= 0.3 * max.lp} style:transform={fuellstand(s.lp / max.lp)}></span>
    </span>
    <span class="ziffern klein">{s.lp} / {max.lp} LP</span>
    <span class="kraftzeile" title="Kraft">
      <Piktogramm name="blitz" />
      <!-- Der Strich zeigt, ab wann ein Angriff geht -->
      <span class="balken kraft" class:knapp={s.kraft < aufgabe[seite].kosten.vorstoss}>
        <span style:transform={fuellstand(s.kraft / max.kraft)}></span>
        <i style:left="{100 * aufgabe[seite].kosten.vorstoss / max.kraft}%"></i>
      </span>
      {#if mut !== 0 && s.lp > 0}
        <span class="klein mut" data-mut={mut} title="Mut: Bei wenig Lebenspunkten füllt sich die Kraft {mut > 0 ? 'schneller' : 'langsamer'}">
          {mut > 0 ? 'bäumt sich auf' : 'verzagt'} {mut > 0 ? '+' : '−'}{Math.abs(mut)} %
        </span>
      {/if}
    </span>
  </div>
{/snippet}

{#snippet steuerkreuz({ seite, knoepfe, gespiegelt }: Kreuz)}
  <div class="kreuz" class:gespiegelt role="group" aria-label="Kommandos{zweispieler ? ` für ${seite === 'eigen' ? drache : gegner.name}` : ''}" data-kreuz={seite}>
    {#each KOMMANDOS as k (k)}
      {@const abbruch = ek.istAbbruch(ab.zustand, seite, k)}
      {@const zuWenig = !abbruch && ab.zustand[seite].kraft < aufgabe[seite].kosten[k]}
      {@const { pfeil, taste: buchstabe } = knoepfe[k]}
      <!-- Drücken zählt sofort; `click` ohne Zeiger (detail 0) kommt von der Tastatur auf dem Knopf -->
      <button
        type="button" class="knopf leise" style:grid-area={k} class:blass={zuWenig} data-kommando={k}
        onpointerdown={(e) => { e.preventDefault(); befehl(k, seite); }}
        onclick={(e) => { if (e.detail === 0) befehl(k, seite); }}
      >
        <span>{#if pfeil}<Piktogramm name={pfeil} />{:else}<span class="nur-finger"><Piktogramm name={pfeilAmKnueppel(seite, k)} /></span>{/if} {#if buchstabe}<span class="taste nur-tasten">{buchstabe}</span>{/if} <strong>{KOMMANDO[k].name}</strong></span>
        <span class="klein">{abbruch ? 'antäuschen' : zuWenig ? (ek.istAngriff(k) ? 'zu wenig Kraft' : 'wirkt halb') : GEGEN[k]}</span>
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
        <span class="klein">{#if auge > 0}wirkt{:else if uebrig}<span class="nur-tasten">Leertaste · </span>einmal{:else}verbraucht{/if}</span>
      </button>
    {/if}
  </div>
{/snippet}

<Spielbuehne
  {schleife}
  minispiel="kampf"
  beschreibung={coach
    ? `Kampf bis zum K. o. gegen ${gegner.name}: ${coach.name} führt ${drache}, du schaust zu. Escape pausiert.`
    : zweispieler
    ? `Kampf bis zum K. o. für zwei: ${drache} mit W Odem, A Ausweichen, S Abwehr, D Vorstoß; ${gegner.name} mit Pfeil hoch Odem, rechts Ausweichen, runter Abwehr, links Vorstoß. Eine Abwehr früh im eigenen Angriff macht daraus eine Finte. Escape pausiert.`
    : `Kampf bis zum K. o. gegen ${gegner.name}. Pfeil rechts oder D Vorstoß, Pfeil hoch oder W Odem, Pfeil links oder A Ausweichen, Pfeil runter oder S Abwehr. Eine Abwehr früh im eigenen Angriff macht daraus eine Finte.${mitAuge ? ' Leertaste Ruhiges Auge.' : ''} Escape pausiert.`}
  bild="{richter ? 'Kampfring' : 'Kampfplatz'}: links {drache}, rechts {gegner.name}{richter ? '; hinten der Richter am Pult' : ''}."
  ansage={schluss}
  bind:leinwand={canvas}
  mauszeiger="var(--zeiger-pfeil)"
  format={{ breite: KAMPF_BREITE, hoehe: KAMPF_HOEHE }}
  fuellend={{ oben: 0, unten: 0 }}
  zeiger={{ onpointerdown: aufsetzen, onpointermove: (e) => knueppel.forEach((k) => k.stand.bewegen(e)), onpointerup: abheben, onpointercancel: abheben, onlostpointercapture: abheben }}
  ontaste={taste}
  onloesen={() => abheben()}
  data-kampfart={aufgabe.art}
  data-phase={phase}
  data-finte-gegner={anlaufRing(ab, 'gegner')?.finte ?? undefined}
  data-getaeuscht={getaeuscht(ab, 'gegner') ? '' : undefined}
  data-haltung-eigen={ab.zustand.eigen.haltung.art}
  data-lp-eigen={ab.zustand.eigen.lp}
  data-lp-gegner={ab.zustand.gegner.lp}
  data-haltung-gegner={ab.zustand.gegner.haltung.art}
  data-angriff-gegner={ab.zustand.gegner.haltung.art === 'anlauf' ? ab.zustand.gegner.haltung.kommando : undefined}
>
  {#snippet oben(pause)}
    <div class="kopf" class:voll>
      {@render leiste('eigen', drache)}
      {@render pause()}
      {@render leiste('gegner', gegner.name)}
    </div>
  {/snippet}

  {#snippet ueberlagerung()}
    {#each coach ? [] : knueppel as k (k.seite)}
      <SteuerknueppelBild knueppel={k.stand} namen={k.namen} ecke={k.seite === 'eigen' ? 'links' : 'rechts'} einladen={perFinger && !testmodus && phase === 'vorlauf'} />
    {/each}
    {#if phase === 'vorlauf'}<p class="countdown ziffern" aria-hidden="true">{countdown}</p>{/if}
    {#if auge > 0 && phase === 'kampf'}
      <div class="auge-schleier"></div>
      <p class="auge-marke" data-auge><Piktogramm name="auge" /> Ruhiges Auge <span class="ziffern">{komma(auge)} s</span></p>
    {/if}
  {/snippet}

  {#snippet unten()}
    <div class="steuerung" class:voll class:zwei={zweispieler}>
      {#if coach}<Coachbild {coach} {drache} />{:else}{#each KREUZE as k (k.seite)}{@render steuerkreuz(k)}{/each}{/if}
      <p class="bericht" data-bericht>{bericht}</p>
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
    transform-origin: left;
  }
  .balken.lp > span {
    transition: transform 0.2s ease-out;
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
  .steuerung {
    display: grid;
    gap: var(--a1) var(--a4);
    align-items: center;
    justify-content: center;
  }
  .steuerung.zwei {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .bericht {
    grid-column: 1 / -1;
    margin: 0;
    max-width: none;
    min-height: 1.5em;
    text-align: center;
  }
  /* Füllende Bühne: Der Bericht steht neben den Kommandos (bei zweien dazwischen), damit das Band flach bleibt */
  .steuerung.voll {
    grid-template-columns: minmax(0, 34rem) minmax(0, 20rem);
  }
  .steuerung.voll.zwei {
    grid-template-columns: minmax(0, 32rem) minmax(6rem, 12rem) minmax(0, 32rem);
  }
  .steuerung.voll .bericht {
    grid-column: 2;
    grid-row: 1;
    text-align: left;
  }
  .steuerung.voll.zwei .bericht {
    text-align: center;
  }
  .kreuz {
    display: grid;
    grid-template-areas: '. odem auge' 'ausweichen abwehr vorstoss';
    grid-template-columns: repeat(3, minmax(0, 11rem));
    gap: var(--a1);
    justify-content: center;
  }
  .kreuz.gespiegelt {
    grid-template-areas: '. odem .' 'vorstoss abwehr ausweichen';
  }
  .taste {
    display: inline-block;
    min-width: 1.3em;
    border: 1px solid currentcolor;
    border-radius: var(--rund-klein);
    font-size: 0.85em;
    text-align: center;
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
    user-select: none;
  }
  /* Daumen brauchen mehr Fläche */
  @media (pointer: coarse) {
    .kreuz button {
      min-height: 3.2rem;
    }
  }
  /* Zu wenig Kraft: zurückgenommen, aber lesbar; der Grund steht im Knopf */
  .kreuz button.blass {
    opacity: 0.75;
    filter: none;
  }
  /* Zu zweit ist weniger Platz: Ein Umbruch machte das Band höher und die Bühne kleiner */
  .zwei .kreuz button {
    padding: 0;
    font-size: 0.95em;
    letter-spacing: 0;
    white-space: nowrap;
  }
  /* Smartphone quer (ADR 0066): Die Kommandos liegen als Viererblock unter dem rechten Daumen; zu zweit hat jeder seine
     auf seiner Seite des Bilds untereinander, damit das Bild dazwischen groß bleibt. Zum Gegner hin liegt weiter „vor“. */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    :global(.spielbuehne.fuellend:has([data-kreuz])) {
      --kreuz-breite: 12.2rem;
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) var(--kreuz-breite);
    }
    :global(.spielbuehne.fuellend:has([data-kreuz='gegner'])) {
      --kreuz-breite: 6.8rem;
      grid-template-columns: var(--kreuz-breite) minmax(0, 1fr) var(--kreuz-breite);
    }
    :global(.spielbuehne.fuellend:has([data-kreuz='gegner']) > .spielbuehne-mitte) {
      grid-area: 2 / 2;
    }
    :global(.spielbuehne.fuellend:has([data-kreuz='gegner']) > .band-unten) {
      display: contents;
    }
    .steuerung.voll {
      grid-template-columns: minmax(0, 1fr);
    }
    .steuerung.voll.zwei {
      display: contents;
    }
    /* Was geschah, steht als Zettel im Bild; für den Satz dazu ist neben den Kommandos kein Platz */
    .steuerung.voll .bericht {
      display: none;
    }
    .kreuz,
    .kreuz.gespiegelt {
      grid-template: 'auge auge' auto 'odem vorstoss' 5.4rem 'ausweichen abwehr' 5.4rem / minmax(0, 1fr) minmax(0, 1fr);
      align-content: end;
    }
    .kreuz.gespiegelt {
      grid-template-areas: 'auge auge' 'vorstoss odem' 'abwehr ausweichen';
    }
    .kreuz button {
      align-content: center;
      border-inline-width: 6px;
      padding: 0;
      font-size: 0.93rem;
    }
    /* „Ausweichen“ bleibt innerhalb des Rahmens */
    .kreuz button strong {
      font-size: 0.84rem;
      letter-spacing: -0.01em;
    }
    .zwei .kreuz,
    .zwei .kreuz.gespiegelt {
      grid-template: 'odem' minmax(0, 1fr) 'vorstoss' minmax(0, 1fr) 'ausweichen' minmax(0, 1fr) 'abwehr' minmax(0, 1fr) / minmax(0, 1fr);
      padding: var(--a1);
      background: var(--papier-hell);
    }
    .zwei .kreuz button strong {
      font-size: 0.77rem;
    }
    .zwei .kreuz .klein {
      font-size: max(11px, 0.78rem);
      line-height: 1.1;
      white-space: nowrap;
    }
    .zwei [data-kreuz='eigen'] {
      grid-area: 2 / 1;
    }
    .zwei [data-kreuz='gegner'] {
      grid-area: 2 / 3;
    }
    /* Der Name steht außen neben seinen Balken statt darüber: zwei Zeilen weniger Kopf sind mehr Bild */
    .kopf {
      gap: var(--a2);
    }
    .partei {
      grid-template: 'name lp zahl' auto 'name kraft kraft' auto / 5.6rem minmax(0, 1fr) auto;
      gap: 0 var(--a2);
      line-height: 1.15;
    }
    .partei.gegner {
      grid-template: 'lp zahl name' auto 'kraft kraft name' auto / minmax(0, 1fr) auto 5.6rem;
    }
    .partei strong {
      grid-area: name;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .balken.lp {
      grid-area: lp;
    }
    .partei > .ziffern {
      grid-area: zahl;
    }
    .kraftzeile {
      grid-area: kraft;
    }
  }
</style>
