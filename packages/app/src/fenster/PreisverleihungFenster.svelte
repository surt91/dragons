<!--
  Preisverleihung (Spieltest 2, Nr. 24): nach den Siegen eines Festtags bzw. nach der Ehrung der Jahreswertung je Preis
  genau die Trophäe, die danach im Trophäenzimmer steht – dasselbe Stück aus dem Kern (`preiseAmFesttag`,
  `preiseDerEhrung`, `ausstellbareStuecke`) und dasselbe Bild in derselben Größe wie im Raum (`StueckBild`, 1,5-fach
  groß gezeigt) –, dazu Drache, Veranstaltung, Platz und wo das Stück jetzt steht.
  Ein Championtitel steht zuerst, mit Festbild und den Meisterschaften, für die er verliehen wird (Auftraggeber 2027-01-01).
  Haken: `data-champion`, `data-champion-grund`, `data-preisverleihung` (Anlass), `data-preis` (Schlüssel der Trophäe), `data-preis-ort`.
-->
<script lang="ts">
  import { type Ausstellort, type Preis, aufnahmen, ausstellbareStuecke, festtag, meistertitel, preisansage, preiseAmFesttag, preiseDerEhrung, sprichSzene } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import DrachenBild from '../lib/komponenten/DrachenBild.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import SzenenBild from '../lib/komponenten/SzenenBild.svelte';
  import StueckBild from '../lib/komponenten/StueckBild.svelte';
  import type { Preisanlass } from '../lib/fenster.ts';
  import { oberflaeche } from '../lib/oberflaeche.svelte.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { datumText, zahlwort } from '../lib/texte.ts';
  import { drachenAussehen, kurzname } from '../raeume/hilfen.ts';

  interface Props {
    anlass: Preisanlass;
    schliessen: () => void;
  }

  let { anlass, schliessen }: Props = $props();
  const s = $derived(spiel.stand);

  /** Die Preise des Anlasses (Kern) und die Überschrift. */
  const preise = $derived.by((): Preis[] => {
    switch (anlass.art) {
      case 'festtag': return preiseAmFesttag(s, anlass.festtagId);
      case 'ehrung': return preiseDerEhrung(s, anlass.jahr);
      default: return anlass satisfies never;
    }
  });
  const untertitel = $derived.by((): string => {
    switch (anlass.art) {
      case 'festtag':
        try {
          return festtag(anlass.festtagId).name;
        } catch {
          return 'Festtag';
        }
      case 'ehrung': return `Jahreswertung, Jahr ${anlass.jahr}`;
      default: return anlass satisfies never;
    }
  });
  /** Ein Championtitel ist der Höhepunkt: eigener Satz, eigenes Bild, zuerst genannt. */
  const champions = $derived(preise.filter((p) => p.meisterschaften));
  const uebrige = $derived(preise.filter((p) => !p.meisterschaften));
  const ansage = $derived(preisansage(s, champions.length > 0 ? 'champion' : anlass.art, anlass.art === 'festtag' ? anlass.festtagId : String(anlass.jahr)));
  const stuecke = $derived(ausstellbareStuecke(s));
  /** Das ausstellbare Stück zur Trophäe des Preises (dasselbe wie im Trophäenzimmer). */
  const stueckVon = (p: Preis) => stuecke.find((x) => x.art === 'trophaee' && x.trophaee.schluessel === p.trophaee.schluessel);

  /** Wo das Stück jetzt steht (Satz je Ausstellort); ohne Ort liegt es in der Truhe. */
  const ORT_TEXT = {
    pokalschrank: 'Steht im Pokalschrank des Trophäenzimmers.',
    vitrine: 'Steht in der Vitrine des Trophäenzimmers.',
    ehrenplatz: 'Steht auf einem Ehrenplatz im Trophäenzimmer.',
    wandplatz: 'Hängt an einem Wandplatz im Trophäenzimmer.',
  } as const satisfies Record<Ausstellort, string>;
  const ortText = (p: Preis): string => {
    const o = stueckVon(p)?.ort;
    return o ? ORT_TEXT[o.ort] : 'Liegt in der Truhe des Trophäenzimmers.';
  };

  /** Ins Trophäenzimmer (schließt alle Fenster). */
  const zumZimmer = (): void => oberflaeche.betrete('trophaeenzimmer');
</script>

<Fenster titel="Preisverleihung" {untertitel} breite={champions.length > 0 ? 'breit' : 'mittel'} aufnahmen={preise.length > 0 ? aufnahmen(sprichSzene(ansage)) : undefined} onschliessen={schliessen}>
  <div class="pv-preise" data-preisverleihung={anlass.art === 'festtag' ? anlass.festtagId : `ehrung:${anlass.jahr}`}>
    {#if preise.length > 0}<p>{ansage}</p>{/if}
    {#each champions as p (p.trophaee.schluessel)}
      {@const st = stueckVon(p)}
      {@const d = p.gewinn.drachenId ? s.drachen[p.gewinn.drachenId] : undefined}
      <article class="pv-champion" data-preis={p.trophaee.schluessel} data-champion>
        {#if d}<SzenenBild bildId="feste/champion-ehrung" aussehen={drachenAussehen(s, d.id)} alt="{kurzname(d)} bei der Ehrung zum Champion" platz="ganz-links" />{/if}
        <div class="pv-text">
          <h3>{p.trophaee.name}<Info von="champion" /></h3>
          <p>{d ? kurzname(d) : p.gewinn.drache} hat {zahlwort(p.meisterschaften!.length)} Meisterschaften gewonnen:</p>
          <ol class="pv-gruende">
            {#each p.meisterschaften! as m (m.veranstaltungId)}<li data-champion-grund>{meistertitel(m.liga, m.disziplin)} <span class="klein leise">{datumText(m.woche)}</span></li>{/each}
          </ol>
          <div class="pv-buehne">
            {#if st}<StueckBild stueck={st} massstab={1.5} />{/if}
          </div>
          <p class="klein leise" data-preis-ort>{ortText(p)}<Info von="trophaeenzimmer" /></p>
        </div>
      </article>
    {/each}
    {#each uebrige as p, i (`${p.trophaee.schluessel}:${i}`)}
      {@const st = stueckVon(p)}
      {@const d = p.gewinn.drachenId ? s.drachen[p.gewinn.drachenId] : undefined}
      <article class="pv-preis" data-preis={p.trophaee.schluessel}>
        <div class="pv-buehne">
          {#if st}<StueckBild stueck={st} massstab={1.5} />{/if}
        </div>
        <div class="pv-text">
          <h3>{p.trophaee.name}</h3>
          {#if p.trophaee.anzahl > 1}<p class="klein leise">Jetzt {p.trophaee.anzahl}-mal gewonnen</p>{/if}
          {#if d}
            <p class="pv-drache">
              <DrachenBild aussehen={drachenAussehen(s, d.id)} alt="" groesse="mini" grund="keiner" />
              <strong>{kurzname(d)}</strong>
            </p>
          {/if}
          <p>{p.gewinn.anlass}</p>
          <p class="klein">
            {#if p.gewinn.platz !== null}<strong>Platz {p.gewinn.platz}</strong> · {/if}{datumText(p.gewinn.woche)}
          </p>
          <p class="klein leise" data-preis-ort>{ortText(p)}<Info von="trophaeenzimmer" /></p>
        </div>
      </article>
    {/each}
    {#if preise.length === 0}<p>Hier gibt es keinen Preis.</p>{/if}
  </div>
  {#snippet fuss()}
    {#if !oberflaeche.festtagWartet}<button class="knopf leise" type="button" onclick={zumZimmer}>Zum Trophäenzimmer</button>{/if}
    <button class="knopf leise" type="button" onclick={schliessen}>Weiter</button>
  {/snippet}
</Fenster>

<style>
  .pv-preise {
    display: grid;
    gap: var(--a5);
  }
  .pv-preis {
    display: grid;
    grid-template-columns: minmax(12rem, auto) 1fr;
    gap: var(--a5);
    align-items: end;
  }
  .pv-champion {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--a5);
    align-items: start;
  }
  .pv-champion .pv-buehne {
    margin: var(--a3) 0 var(--a2);
  }
  .pv-gruende {
    margin: 0 0 var(--a2);
    padding-left: 1.4em;
  }
  .pv-buehne {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    padding: var(--a3) var(--a4) 0;
    border-bottom: 3px solid var(--tinte-leise);
  }
  .pv-text h3 {
    margin: 0 0 var(--a1);
  }
  .pv-text p {
    margin: 0 0 var(--a1);
  }
  .pv-drache {
    display: flex;
    align-items: center;
    gap: var(--a2);
  }
  @media (max-width: 40rem) {
    .pv-champion,
    .pv-preis {
      grid-template-columns: 1fr;
    }
  }
</style>
