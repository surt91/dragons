<!--
  Gestüt gründen (ADR 0031): Urkunde ausfüllen (Name, Züchter, Kennzeichen, Wappen, Voreinstellung) → Startweg wählen →
  Gründungsmarkt, Gründerwerkstatt oder Szenario (ADR 0056) → siegeln. Neben einem laufenden Gestüt legt das Siegel ein
  weiteres an (ADR 0050). Beim ersten Start geht es nach dem Schließen klassisch weiter (Einstieg); der Knopf auf der Urkunde heißt
  dann „Klassisch beginnen“ statt „Abbrechen“. Schließkreuz und Esc tun in jedem Schritt dasselbe wie dieser Knopf, fragen nach
  Eingaben aber erst nach (`oberflaeche.meldeEntwurf`); ein Klick neben das Fenster schließt nicht (`WEGKLICKBAR`).
  Prüfungen kommen aus dem Kern (`pruefeUrkunde`, `pruefeNeuesSpiel`). Haken: `data-gruenden` (Schritt),
  `data-voreinstellung`, `data-startweg`, `data-gruenden-weiter`, `data-gruenden-zurueck`, `data-siegeln`.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    GRUENDUNGSWEGE, GRUENDUNGSWEG_NAME, SZENARIEN, SZENARIO_IDS, SCHWIERIGKEIT_NAME, SCHWIERIGKEIT_OHNE_WAHL, SCHWIERIGKEIT_REIHENFOLGE, START, URKUNDE,
    WAPPEN_VORGABE, gestuetKuerzel, gruenderNamenVorschlag, gruendungsmarkt, pruefeNeuesSpiel, pruefeUrkunde, wildtypEntwurf,
    type GruenderPaar, type Gruenderwahl, type Gruendungsweg, type NeuesSpielOptionen, type Schwierigkeit, type SzenarioId, type Wappen,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import GruendungsmarktTeil from './GruendungsmarktTeil.svelte';
  import SpielstandImportTeil from './SpielstandImportTeil.svelte';
  import SzenarioWahlTeil from './SzenarioWahlTeil.svelte';
  import WappenWahlTeil from './WappenWahlTeil.svelte';
  import WerkstattTeil from './WerkstattTeil.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Gruendungsurkunde from '../lib/komponenten/Gruendungsurkunde.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import { pruefeImportDatei } from '../lib/datei.ts';
  import type { GruendenSchritt } from '../lib/fenster.ts';
  import type { GelesenesPaket } from '../lib/spielstand-paket.ts';
  import { GRUENDUNGSWEG_INFO, GRUENDUNGSWEG_SATZ, gradSatz, gradSpielSatz } from '../lib/gruendung.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { gruendeWeiteres, weiteresGestuetGrund } from '../lib/gestuete.ts';
  import { zufallsSeed } from '../lib/speicher.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { neuesTutorial, tutorial } from '../lib/tutorial.svelte.ts';

  let { schritt: schrittStart, grad: gradStart, schliessen }: { schritt?: GruendenSchritt; grad?: Schwierigkeit; schliessen: () => void } = $props();

  /** Weltsamen: aus der Adresse (`?seed=`), sonst zufällig; er bestimmt Gründungsmarkt und Muster der Werkstatt. */
  const seed = spiel.adressSeed ?? zufallsSeed();
  let schritt = $state<GruendenSchritt>(untrack(() => schrittStart ?? 'urkunde'));
  let grad = $state<Schwierigkeit>(untrack(() => gradStart ?? SCHWIERIGKEIT_OHNE_WAHL));
  /** Startweg, den ein aufgeschlagener Schritt schon voraussetzt. */
  const WEG_DES_SCHRITTS = { urkunde: 'klassisch', start: 'klassisch', markt: 'markt', werkstatt: 'werkstatt', szenario: 'szenario' } as const satisfies Record<GruendenSchritt, Gruendungsweg>;
  let weg = $state<Gruendungsweg>(untrack(() => WEG_DES_SCHRITTS[schrittStart ?? 'urkunde']));
  let name = $state<string>(START.gestuetName);
  let zuechter = $state('');
  let kuerzelEigen = $state<string | null>(null);
  const kuerzel = $derived(kuerzelEigen ?? gestuetKuerzel(name.trim() || START.gestuetName));
  let wappen = $state<Wappen>(WAPPEN_VORGABE);
  let ohneAbschied = $state(false);
  let mitTutorial = $state(false);
  let dateiFeld = $state<HTMLInputElement | null>(null);
  let importVorschau = $state.raw<{ paket: GelesenesPaket; dateiname: string } | null>(null);
  let gewaehlt = $state<string[]>([]);
  /** Würfe je Platz des Gründungsmarkts (`neuGewuerfelt`); der Knopf „Neu würfeln“ zählt sie hoch. */
  let wuerfe = $state<readonly number[]>([]);
  const startNamen = gruenderNamenVorschlag(seed);
  let paar = $state.raw<GruenderPaar>([
    wildtypEntwurf('funkendrache', 'weiblich', seed % 2 ** 31, startNamen[0]),
    wildtypEntwurf('funkendrache', 'maennlich', (seed * 31 + 7) % 2 ** 31, startNamen[1]),
  ]);

  const angebote = $derived(gruendungsmarkt(seed, grad, wuerfe));
  // Wechselt die Voreinstellung, gilt ein anderer Markt und vielleicht eine andere Artenliste: Wahl und Paar neu
  let gradVorher = untrack(() => grad);
  $effect(() => {
    if (grad === gradVorher) return;
    gradVorher = grad;
    gewaehlt = [];
    wuerfe = [];
    paar = [
      wildtypEntwurf('funkendrache', 'weiblich', paar[0].musterSeed, paar[0].name),
      wildtypEntwurf('funkendrache', 'maennlich', paar[1].musterSeed, paar[1].name),
    ];
  });

  let szenario = $state<SzenarioId>(SZENARIO_IDS[0]);
  /** Ein Szenario bringt Weltsamen und Voreinstellung mit. */
  const welt = $derived(weg === 'szenario' ? SZENARIEN[szenario].weltsamen : seed);
  const gewaehlterGrad = $derived(weg === 'szenario' ? SCHWIERIGKEIT_OHNE_WAHL : grad);

  const urkundenGrund = $derived(pruefeUrkunde({ name, zuechter, kuerzel, wappen }));
  const wahl = $derived.by((): Gruenderwahl => {
    switch (weg) {
      case 'klassisch': return { weg: 'klassisch' };
      case 'markt': return { weg: 'markt', angebote: gewaehlt, wuerfe };
      case 'werkstatt': return { weg: 'werkstatt', paar };
      case 'szenario': return { weg: 'szenario', szenario };
      default: return weg satisfies never;
    }
  });
  const optionen = $derived<NeuesSpielOptionen>({
    gestuetName: name.trim(), kuerzel, zuechter: zuechter.trim(), wappen, schwierigkeit: gewaehlterGrad, gruender: wahl,
    ...(ohneAbschied ? { ohneAbschied: true } : {}),
  });
  // Entwurf: Urkunde, Startweg und Gründer weichen vom Anfang ab (der Schritt zählt nicht)
  const inhalt = $derived(JSON.stringify([name, zuechter, kuerzel, wappen, grad, weg, ohneAbschied, mitTutorial, gewaehlt, wuerfe, paar]));
  const inhaltAnfang = untrack(() => inhalt);
  onMount(() => oberflaeche.meldeEntwurf(
    () => inhalt !== inhaltAnfang,
    () => (spiel.gruendungAnbieten ? 'Deine Eingaben gehen verloren. Dein Gestüt beginnt dann klassisch.' : 'Deine Eingaben gehen verloren.'),
  ));
  let gruendet = $state(false);
  const daneben = spiel.gruendetDaneben;
  const grund = $derived((daneben ? weiteresGestuetGrund() : null) ?? pruefeNeuesSpiel(welt, optionen));

  const TITEL = {
    urkunde: 'Gestüt gründen', start: 'Wie beginnt dein Gestüt?', markt: 'Gründungsmarkt', werkstatt: 'Gründerwerkstatt', szenario: 'Szenario wählen',
  } as const satisfies Record<GruendenSchritt, string>;
  const BREITE = { urkunde: 'voll', start: 'breit', markt: 'voll', werkstatt: 'voll', szenario: 'breit' } as const satisfies Record<GruendenSchritt, 'breit' | 'voll'>;

  /** Der Knopf rechts unten: weiter zum nächsten Schritt oder siegeln. */
  function fussKnopf(sch: GruendenSchritt, w: Gruendungsweg): 'weiter' | 'siegeln' {
    switch (sch) {
      case 'urkunde': return 'weiter';
      case 'start': return GRUENDUNGSWEG_EIGENER_SCHRITT[w] ? 'weiter' : 'siegeln';
      case 'markt': case 'werkstatt': case 'szenario': return 'siegeln';
      default: return sch satisfies never;
    }
  }
  const knopf = $derived(fussKnopf(schritt, weg));
  /** Was „Weiter“ sperrt: auf der Urkunde ihre Prüfung, sonst nichts. */
  const WEITER_GRUND = { urkunde: true, start: false, markt: false, werkstatt: false, szenario: false } as const satisfies Record<GruendenSchritt, boolean>;
  const weiterGrund = $derived(WEITER_GRUND[schritt] ? urkundenGrund : null);

  function zurueck(): void {
    switch (schritt) {
      case 'urkunde': abbrechen(); return;
      case 'start': schritt = 'urkunde'; return;
      case 'markt': case 'werkstatt': case 'szenario': schritt = 'start'; return;
      default: schritt satisfies never;
    }
  }

  function weiter(): void {
    switch (schritt) {
      case 'urkunde': schritt = 'start'; return;
      case 'start': {
        const naechster = GRUENDUNGSWEG_EIGENER_SCHRITT[weg];
        if (naechster) schritt = naechster;
        else void siegeln();
        return;
      }
      case 'markt': case 'werkstatt': case 'szenario': void siegeln(); return;
      default: schritt satisfies never;
    }
  }

  async function siegeln(): Promise<void> {
    if (gruendet) return;
    if (daneben) {
      // Gelingt es, lädt die Seite mit dem neuen Gestüt neu und zeigt den Einstieg
      gruendet = true;
      gruendet = await gruendeWeiteres(welt, optionen, mitTutorial ? neuesTutorial(welt) : null);
      return;
    }
    if (!spiel.gruende(welt, optionen)) return;
    if (mitTutorial) tutorial.starte(welt);
    else tutorial.beende();
    // betreten schließt alle Fenster, auch dieses
    oberflaeche.betrete('hof');
    oberflaeche.oeffne({ art: 'einstieg' });
  }

  /** Der Knopf links neben „Weiter“; ohne Siegel beginnt beim ersten Start das klassische Spiel (`abbrechen`). */
  function zurueckText(sch: GruendenSchritt): string {
    switch (sch) {
      case 'urkunde': return spiel.gruendungAnbieten ? 'Klassisch beginnen' : 'Abbrechen';
      case 'start': case 'markt': case 'werkstatt': case 'szenario': return 'Zurück';
      default: return sch satisfies never;
    }
  }

  /** Schließen ohne Siegel: Beim ersten Start geht es mit dem klassischen Spiel weiter. */
  function abbrechen(): void {
    const erster = spiel.gruendungAnbieten;
    spiel.gruendungAnbieten = false;
    schliessen();
    if (erster) oberflaeche.oeffne({ art: 'einstieg' });
  }

  async function dateiGewaehlt(e: Event & { currentTarget: HTMLInputElement }): Promise<void> {
    const datei = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!datei) return;
    importVorschau = await pruefeImportDatei(datei);
  }

  /** Startwege mit eigenem Schritt; der klassische Start wird gleich gesiegelt. */
  const GRUENDUNGSWEG_EIGENER_SCHRITT = { klassisch: null, markt: 'markt', werkstatt: 'werkstatt', szenario: 'szenario' } as const satisfies Record<Gruendungsweg, GruendenSchritt | null>;
  /** Für das erste Spiel empfohlen. */
  const EMPFOHLEN = { klassisch: true, markt: false, werkstatt: false, szenario: false } as const satisfies Record<Gruendungsweg, boolean>;
</script>

<Fenster art="blatt" titel={TITEL[schritt]} breite={BREITE[schritt]} untertitel={schritt === 'urkunde' ? undefined : `${name.trim() || '…'} · ${SCHWIERIGKEIT_NAME[gewaehlterGrad]}`} onschliessen={abbrechen}>
  <div data-gruenden={schritt} data-voreinstellung={grad} data-startweg={weg}>
    {#if importVorschau}
      <SpielstandImportTeil
        paket={importVorschau.paket}
        dateiname={importVorschau.dateiname}
        ohneAktuellenStand={spiel.gruendungAnbieten}
        onabbrechen={() => (importVorschau = null)}
        ongeladen={() => { importVorschau = null; oberflaeche.betrete('hof'); }}
      />
    {:else if schritt === 'urkunde'}
      <div class="gruenden-urkunde">
        <div class="gruenden-formular">
          <label class="feld"><span>Name des Gestüts<Info von="zwingername" /></span>
            <input type="text" bind:value={name} maxlength={URKUNDE.nameHoechstens} data-feld="name" /></label>
          <label class="feld"><span>Kürzel<Info von="kennzeichen" /></span>
            <input type="text" value={kuerzel} maxlength="2" size="3" oninput={(e) => (kuerzelEigen = e.currentTarget.value.toLocaleUpperCase('de'))} data-feld="kuerzel" /></label>
          <label class="feld gruenden-breit"><span>Dein Name als Züchter</span>
            <input type="text" bind:value={zuechter} maxlength={URKUNDE.zuechterHoechstens} placeholder="freiwillig" data-feld="zuechter" /></label>
          <fieldset class="gruenden-gruppe gruenden-breit">
            <legend>Wappen<Info von="wappen" /></legend>
            <WappenWahlTeil bind:wappen />
          </fieldset>
          <fieldset class="gruenden-gruppe gruenden-breit" data-voreinstellungen>
            <legend>Voreinstellung<Info von="voreinstellung" /></legend>
            <div class="gruenden-grade">
              {#each SCHWIERIGKEIT_REIHENFOLGE as g (g)}
                <label class="gruenden-grad"><input type="radio" name="voreinstellung" value={g} checked={grad === g} onchange={() => (grad = g)} data-grad={g} />
                  <strong>{SCHWIERIGKEIT_NAME[g]}</strong></label>
              {/each}
            </div>
            <p class="klein">{gradSatz(grad)}</p>
            <p class="klein" data-grad-spiel>{gradSpielSatz(grad)}</p>
          </fieldset>
          <span class="gruenden-option gruenden-breit">
            <label class="schalter" data-feld="ohneAbschied">
              <input type="checkbox" bind:checked={ohneAbschied} />
              <strong>Ohne Abschied</strong>
            </label><Info von="ohneAbschied" />
          </span>
          <span class="gruenden-option gruenden-breit">
            <label class="schalter" data-feld="tutorial">
              <input type="checkbox" bind:checked={mitTutorial} />
              <strong>Lehrjahr-Tutorial</strong>
            </label><Info von="tutorial" />
          </span>
        </div>
        <div><Gruendungsurkunde name={name.trim()} {zuechter} {kuerzel} {wappen} grad={gewaehlterGrad} {weg} /></div>
      </div>
    {:else if schritt === 'start'}
      <p>Für dein erstes Spiel genügt der klassische Start.</p>
      <div class="gruenden-wege" role="radiogroup" aria-label="Startweg">
        {#each GRUENDUNGSWEGE as w (w)}
          <label class="gruenden-weg" class:gewaehlt={weg === w}>
            <input type="radio" name="startweg" value={w} checked={weg === w} onchange={() => (weg = w)} data-weg={w} />
            <span><strong>{GRUENDUNGSWEG_NAME[w]}</strong>{#if EMPFOHLEN[w]} <span class="abzeichen moos">empfohlen</span>{/if}<br />
              <span class="klein">{GRUENDUNGSWEG_SATZ[w]}</span></span>
            <Info von={GRUENDUNGSWEG_INFO[w]} />
          </label>
        {/each}
      </div>
    {:else if schritt === 'markt'}
      <GruendungsmarktTeil {grad} {angebote} bind:gewaehlt bind:wuerfe />
    {:else if schritt === 'werkstatt'}
      <WerkstattTeil {grad} {seed} bind:paar />
    {:else if schritt === 'szenario'}
      <SzenarioWahlTeil bind:gewaehlt={szenario} />
    {/if}
  </div>
  <input bind:this={dateiFeld} class="unsichtbar" type="file" accept=".json,application/json" tabindex="-1" aria-hidden="true" onchange={dateiGewaehlt} />
  {#snippet fuss()}
    {#if !importVorschau}
      {#if schritt === 'urkunde'}
        <button type="button" class="knopf leise" onclick={() => dateiFeld?.click()} data-gruenden-laden><Piktogramm name="laden" /> Spielstand laden …</button>
      {/if}
      <button type="button" class="knopf leise" onclick={zurueck} data-gruenden-zurueck>{zurueckText(schritt)}</button>
      {#if knopf === 'weiter'}
        <span data-gruenden-weiter><Aktionsknopf grund={weiterGrund} onclick={weiter}>Weiter</Aktionsknopf></span>
      {:else}
        <span data-siegeln><Aktionsknopf {grund} onclick={siegeln}>Gestüt gründen</Aktionsknopf></span>
      {/if}
    {/if}
  {/snippet}
</Fenster>

<style>
  .gruenden-urkunde {
    display: grid;
    grid-template-columns: minmax(20rem, 28rem) 1fr;
    gap: 1.4rem;
    align-items: start;
  }
  .gruenden-formular {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.5rem 0.8rem;
    align-content: start;
  }
  .gruenden-breit {
    grid-column: 1 / -1;
  }
  .gruenden-gruppe {
    border: 1px solid var(--tinte-hauch);
    border-radius: 6px;
    padding: 0.3rem 0.7rem 0.6rem;
    display: grid;
    gap: 0.4rem;
  }
  .gruenden-grade {
    display: flex;
    gap: 0.5rem;
  }
  .gruenden-grad {
    flex: 1;
    display: flex;
    gap: 0.4rem;
    align-items: center;
    padding: 0.3rem 0.5rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .gruenden-grad:has(input:checked) {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  .gruenden-gruppe p {
    margin: 0;
  }
  .gruenden-option {
    display: flex;
    align-items: center;
  }
  .gruenden-wege {
    display: grid;
    gap: 0.6rem;
  }
  .gruenden-weg {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.7rem;
    align-items: center;
    padding: 0.6rem 0.8rem;
    border: 2px solid var(--tinte-hauch);
    border-radius: 6px;
    cursor: var(--zeiger-benutzen);
  }
  .gruenden-weg.gewaehlt {
    border-color: var(--rote-tinte);
    background: var(--wasch);
  }
  /* Smartphone quer (ADR 0065) */
  @media (hover: none) and (pointer: coarse) and (max-height: 500px) {
    .gruenden-urkunde {
      grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
      gap: var(--a3);
      font-size: 0.93rem;
    }
    .gruenden-formular {
      grid-template-columns: minmax(0, 1fr) 5rem;
    }
    .gruenden-urkunde :global(input[type='text']) {
      min-width: 0;
      width: 100%;
    }
  }
</style>
