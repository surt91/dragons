<!--
  Entwicklerseite: Prototyp des Echtzeit-Kampfs zum Probespielen (ADR 0061). Wertet nichts aus und ändert keinen Stand.

  URL: #/minispiele?prototyp=echtzeit, dazu eigen=<Art oder Drachen-Id>, gegner=<Art>, fuehrung=leicht|mittel|stark,
  tempo=ruhig|normal|flott, seed=<Zahl>, ringe=0, auge=0, selbst=<0–1> (ein Pilot kämpft, startet sofort), halt=<Sekunden>.
-->
<script lang="ts">
  import {
    ARTEN, type ArtId, type Aussehen, KAMPF_ECHTZEIT, NPC_ARTWERTE, REFERENZ_AUSSEHEN, SPIEL_ARTEN, type SpielArt, aussehenVon, echtzeitkampf as ek, kalender,
    kampfattributeVon, phaenotypVon, probeEchtzeitaufgabe, stallDrachen,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import { spiel as spielstand } from '../lib/spiel.svelte.ts';
  import { type EchtzeitAblauf, KAMPFTEMPO, type Kampftempo } from '../minispiele/kampf/echtzeit/ablauf.ts';
  import EchtzeitSpiel from '../minispiele/kampf/echtzeit/EchtzeitSpiel.svelte';
  import { type Kampfpaar, ladeKampfpaar } from '../minispiele/kampf/figur.ts';
  import { kampfGegner } from '../minispiele/kampf/gegner.ts';
  import { FIGUREN_PLATZ } from '../minispiele/kampf/zeichnen.ts';
  import { festkulisse } from '../minispiele/festkulisse.ts';
  import { ladeKulisse } from '../minispiele/kulissenbild.ts';

  interface Props {
    abfrage: Record<string, string>;
  }
  let { abfrage }: Props = $props();

  type Eigene = Parameters<typeof probeEchtzeitaufgabe>[0]['eigen'];
  interface Auswahl {
    readonly id: string;
    readonly name: string;
    readonly aussehen: Aussehen;
    readonly werte: Eigene;
  }
  const FUEHRUNG = { leicht: { name: 'leicht', p: 0.15 }, mittel: { name: 'mittel', p: 0.5 }, stark: { name: 'stark', p: 0.85 } } as const;
  type Staerke = keyof typeof FUEHRUNG;
  const STAERKEN = Object.keys(FUEHRUNG) as Staerke[];
  const TEMPI = Object.keys(KAMPFTEMPO) as Kampftempo[];

  const auswahl = $derived.by((): Auswahl[] => {
    const woche = spielstand.stand.woche;
    const arten = SPIEL_ARTEN.map((art) => ({ id: art, name: `${ARTEN[art].name} (typisch)`, aussehen: REFERENZ_AUSSEHEN[art as ArtId], werte: NPC_ARTWERTE[art] }));
    const eigene = stallDrachen(spielstand.stand).map((d) => {
      const ph = phaenotypVon(d);
      return { id: d.id, name: d.name, aussehen: aussehenVon(d, woche, ph), werte: { ...kampfattributeVon(d, woche, ph), gelassenheit: ph.potenzial.gelassenheit } };
    });
    return [...arten, ...eigene];
  });

  const start = (() => {
    const a = abfrage;
    const aus = <T extends string>(liste: readonly T[], x: string | undefined, sonst: T): T => liste.find((y) => y === x) ?? sonst;
    const zahl = (x: string | undefined): number | undefined => (x && Number.isFinite(Number(x)) ? Number(x) : undefined);
    return {
      eigen: aus(auswahl.map((x) => x.id), a['eigen'], 'glutdrache'), gegner: aus<SpielArt>(SPIEL_ARTEN, a['gegner'], 'glutdrache'),
      staerke: aus(STAERKEN, a['fuehrung'], 'leicht'), tempo: aus(TEMPI, a['tempo'], 'normal'), seed: zahl(a['seed']) ?? 1,
      ringe: a['ringe'] !== '0', auge: a['auge'] !== '0', selbst: zahl(a['selbst']), halt: zahl(a['halt']),
    };
  })();

  let eigenId = $state(start.eigen);
  let gegnerart = $state<SpielArt>(start.gegner);
  let staerke = $state<Staerke>(start.staerke);
  let tempo = $state<Kampftempo>(start.tempo);
  let ringe = $state(start.ringe);
  let mitAuge = $state(start.auge);
  let seed = $state(start.seed);

  const eigen = $derived(auswahl.find((x) => x.id === eigenId) ?? auswahl[0]!);
  const gegner = $derived(kampfGegner({ name: `Gegner (${ARTEN[gegnerart].name})`, gestuet: 'Entwicklerseite', art: gegnerart }));
  const aufgabe = $derived(probeEchtzeitaufgabe({ seed, eigen: eigen.werte, gegnerart, niveau: 1, fuehrung: FUEHRUNG[staerke].p, auge: mitAuge ? 1 : 0 }));
  const kulisse = $derived(festkulisse('kampf', kalender(spielstand.stand.woche).jahreszeit));
  $effect(() => { ladeKulisse(kulisse); });

  let laeuft = $state(false);
  let ergebnis = $state.raw<EchtzeitAblauf | null>(null);
  let paar = $state.raw<Kampfpaar | null>(null);
  let geladen = $state(false);

  // Beide Figuren im selben Maßstab; misslingt es, läuft der Kampf mit Umrissen
  $effect(() => {
    const [a, g] = [eigen.aussehen, gegner];
    let aktuell = true;
    geladen = false;
    ladeKampfpaar(a, g, FIGUREN_PLATZ).then(
      (p) => { if (aktuell) paar = p; },
      (fehler: unknown) => { if (aktuell) paar = null; console.error('Kampffiguren nicht geladen', fehler); },
    ).finally(() => {
      if (!aktuell) return;
      geladen = true;
      if (start.selbst !== undefined && !ergebnis) laeuft = true;
    });
    return () => { aktuell = false; };
  });

  function beginnen(): void {
    if (ergebnis) seed++;
    ergebnis = null;
    laeuft = true;
  }
  function fertig(e: EchtzeitAblauf): void {
    ergebnis = e;
    laeuft = false;
  }

  const komma = (x: number, stellen = 1): string => x.toFixed(stellen).replace('.', ',');
  const sekunden = (schritte: number): string => `${komma(schritte / KAMPF_ECHTZEIT.schritteJeSekunde, 2)} s`;
  const reaktion = $derived.by(() => {
    const r = ergebnis?.zaehler.reaktionen ?? [];
    return r.length === 0 ? null : r.reduce((a, b) => a + b, 0) / r.length;
  });
  const AUSGANG: Readonly<Record<ek.Echtzeitsieger, string>> = { eigen: 'Gewonnen', gegner: 'Verloren', keiner: 'Beide k. o. – unentschieden' };
</script>

<Seitenkopf titel="Prototyp: Echtzeit-Kampf" symbol="wuerfel">
  {#if !laeuft}<p>Zum Probespielen, ohne Wertung. Ton und Zweispieler fehlen noch. <a href="#/minispiele">Alle Minispiele</a></p>{/if}
</Seitenkopf>

<div class="aufbau" class:laeuft>
  <!-- Im Kampf gehört der Platz der Bühne -->
  <form class="blatt stapel" hidden={laeuft} onsubmit={(e) => e.preventDefault()} aria-label="Einstellungen für den Kampf">
    <fieldset class="stapel">
      <label class="feld"><span>Dein Drache</span>
        <select bind:value={eigenId}>{#each auswahl as d (d.id)}<option value={d.id}>{d.name}</option>{/each}</select>
      </label>
      <label class="feld"><span>Gegner</span>
        <select bind:value={gegnerart}>{#each SPIEL_ARTEN as a (a)}<option value={a}>{ARTEN[a].name}</option>{/each}</select>
      </label>
      <label class="feld"><span>Können des Gegners</span>
        <select bind:value={staerke}>{#each STAERKEN as s (s)}<option value={s}>{FUEHRUNG[s].name}</option>{/each}</select>
      </label>
      <label class="feld"><span>Kampftempo</span>
        <select bind:value={tempo}>{#each TEMPI as t (t)}<option value={t}>{KAMPFTEMPO[t].name}</option>{/each}</select>
      </label>
      <label class="schalter"><input type="checkbox" bind:checked={ringe} /> <span>Ringe über Angreifern</span></label>
      <label class="schalter"><input type="checkbox" bind:checked={mitAuge} /> <span>Ruhiges Auge</span></label>
    </fieldset>
    <dl class="klein" data-reflexe>
      <dt>Reflexe</dt>
      <dd>{Math.round(aufgabe.eigen.reflexe)} gegen {Math.round(aufgabe.gegner.reflexe)}</dd>
      <dt>Dein Anlauf (Vorstoß / Odem)</dt>
      <dd>{sekunden(ek.anlaufDauer('vorstoss', aufgabe.eigen, aufgabe.gegner))} / {sekunden(ek.anlaufDauer('odem', aufgabe.eigen, aufgabe.gegner))}</dd>
      <dt>Anlauf des Gegners</dt>
      <dd>{sekunden(ek.anlaufDauer('vorstoss', aufgabe.gegner, aufgabe.eigen))} / {sekunden(ek.anlaufDauer('odem', aufgabe.gegner, aufgabe.eigen))}</dd>
    </dl>
  </form>

  <div class="spielflaeche">
    {#if laeuft}
      {#key seed}
        <EchtzeitSpiel {aufgabe} drache={eigen.name} {gegner} {paar} kulisseBild={kulisse} tempo={KAMPFTEMPO[tempo].faktor} {ringe}
          selbstlauf={start.selbst} haltBei={start.halt} onfertig={fertig} />
      {/key}
    {:else}
      <section class="blatt stapel" aria-live="polite">
        {#if ergebnis}
          {@const n = ergebnis.zaehler}
          <h2 class="zier" data-ausgang={ergebnis.zustand.sieger}>{AUSGANG[ergebnis.zustand.sieger ?? 'keiner']}</h2>
          <dl>
            <dt>Dauer</dt><dd>{komma(ergebnis.zustand.schritt / KAMPF_ECHTZEIT.schritteJeSekunde)} s Kampfzeit</dd>
            <dt>Übrig</dt><dd>{ergebnis.zustand.eigen.lp} LP gegen {ergebnis.zustand.gegner.lp} LP</dd>
            <dt>Angriffe des Gegners</dt><dd>{n.gekontert} gekontert, {n.falsch} falsch abgewehrt, {n.offen} voll getroffen</dd>
            {#if n.finten > 0}<dt>Finten des Gegners</dt><dd>{n.finten}, darauf hereingefallen {n.hereingefallen}</dd>{/if}
            <dt>Deine Angriffe</dt><dd>{n.eigeneAngriffe}, davon {n.durchgekommen} durchgekommen</dd>
            {#if n.eigeneFinten > 0}<dt>Deine Finten</dt><dd>{n.eigeneFinten}, davon {n.gelungen} gelungen</dd>{/if}
            {#if reaktion !== null}<dt>Deine Reaktion im Mittel</dt><dd>{sekunden(reaktion)} nach Beginn des Anlaufs</dd>{/if}
          </dl>
        {:else}
          <h2 class="zier">So geht es</h2>
          <ul>
            <li><strong>Er duckt sich</strong> (Pfeil im Ring): Vorstoß. Weich aus mit <kbd>←</kbd> oder <kbd>A</kbd>.</li>
            <li><strong>Er holt Luft</strong> (Flamme im Ring): Odem. Wehr ab mit <kbd>↓</kbd> oder <kbd>S</kbd>.</li>
            <li><strong>Du greifst an</strong> mit <kbd>→</kbd> oder <kbd>D</kbd> (Vorstoß), <kbd>↑</kbd> oder <kbd>W</kbd> (Odem). Am besten gleich nach einem Konter.</li>
            <li>Die Abwehr hält nur kurz: nicht zu früh drücken.</li>
            <li><strong>Finte des Gegners:</strong> Ab mittlerem Können bricht der Gegner manchmal mitten im Anlauf ab, der Ring zerspringt. Der echte Angriff folgt sofort. Warte mit der Abwehr, bis der Ring gut halb leer ist.</li>
            <li><strong>Deine Finte:</strong> Greif an und drück gleich danach eine Abwehrtaste (<kbd>←</kbd> oder <kbd>↓</kbd>), solange dein Ring mehr als halb voll ist. Fällt der Gegner herein, kann er kurz nicht abwehren: Greif sofort an.</li>
            {#if mitAuge}<li><strong>Ruhiges Auge</strong> (<kbd>Leertaste</kbd>, einmal): Der Gegner wird kurz langsamer, seine Finten sind gestrichelt.</li>{/if}
            <li><strong>Mut:</strong> Ist ein Drache fast besiegt, füllt sich seine Kraft schneller, wenn er mutig ist, sonst langsamer.</li>
          </ul>
        {/if}
        <p><button class="knopf" type="button" onclick={beginnen} disabled={!geladen} data-start>{ergebnis ? 'Noch einmal' : 'Los geht’s'}</button></p>
      </section>
    {/if}
  </div>
</div>

<style>
  .aufbau {
    display: grid;
    grid-template-columns: 16rem minmax(0, 1fr);
    gap: var(--a4);
    align-items: start;
  }
  .aufbau.laeuft {
    grid-template-columns: minmax(0, 1fr);
  }
  form[hidden] {
    display: none;
  }
  @media (max-width: 980px) {
    .aufbau {
      grid-template-columns: 1fr;
    }
    .spielflaeche {
      order: -1;
    }
  }
  .spielflaeche {
    --spielbuehne-abzug: 29rem;
    --spielbuehne-mitte-min: min-content;
    min-width: 0;
  }
  form.blatt {
    padding: var(--a4);
  }
  fieldset {
    border: 0;
    padding: 0;
    min-width: 0;
  }
  select {
    width: 100%;
    min-width: 0;
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 0 0 var(--a1);
  }
</style>
