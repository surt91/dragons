<!--
  Labor: Geräte kaufen, Personal einstellen und entlassen – mit Erklärung, was es freischaltet.
-->
<script lang="ts">
  import {
    COACH, FACHGEBIETE, GERAETE, type GeraetId, type PersonalKandidat, SPANNE_JE_STUFE, STALLBURSCHE, entlassePersonal,
    kaufeGeraet, personalKandidaten, stellePersonalEin,
  } from '@drachen/kern';
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import Piktogramm from '../lib/komponenten/Piktogramm.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { formatGold } from '../lib/texte.ts';
  import { formatP } from '../lib/format.ts';

  const s = $derived(spiel.stand);
  const geraete = Object.values(GERAETE);
  const kandidaten = $derived(personalKandidaten(s));

  const FREISCHALTUNG: Record<GeraetId, string> = {
    messstand: 'Steckbriefe zeigen exakte Zahlen statt fünf Stufen.',
    pigmentprisma: 'Farbgene erscheinen im Steckbrief und in der Prognose.',
    blutprobenkasten: 'Trägerstatus für Erbkrankheiten wird sichtbar.',
    erbfolgeAbakus: 'Die Zucht zeigt Wahrscheinlichkeiten für den Nachwuchs – nur für bekannte Gene.',
    schierlampe: 'Im Bruthaus: Geschlecht, Vitalität und Elementanlage jedes Eis werden sichtbar.',
  };

  function wirkung(p: Pick<PersonalKandidat, 'rolle' | 'disziplin' | 'fach' | 'stufe'>): string {
    if (p.rolle === 'coach') {
      const fuer = p.disziplin === 'alle' ? 'alle Disziplinen' : p.disziplin === 'rennen' ? 'Rennen' : 'Schauen';
      return `Coach für ${fuer}: übernimmt Starts mit p ≈ ${formatP(COACH.pBasis + COACH.pJeSkill * p.stufe)} (Skill ${p.stufe}).`;
    }
    const fach = p.fach ? FACHGEBIETE[p.fach] : undefined;
    if (!fach) return '';
    const geraet = GERAETE[fach.deckt].name;
    const genau = p.stufe >= 3 ? 'exakt wie das Gerät' : `als Spanne (Breite ${SPANNE_JE_STUFE[p.stufe]?.attribut ?? '?'} Punkte bei Werten)`;
    return `${fach.name}: zeigt, was der ${geraet} zeigt – ${genau}.`;
  }

  const stufeText = (p: Pick<PersonalKandidat, 'rolle' | 'stufe'>): string =>
    p.rolle === 'coach' ? `Skill ${p.stufe} von 10` : `Stufe ${p.stufe} von 3 (${['', 'Anfänger', 'Geselle', 'Experte'][p.stufe] ?? ''})`;
</script>

<Seitenkopf titel="Labor und Personal" symbol="kolben">
  <p>Geräte und Wissenschaftler machen Gene und Werte sichtbar – Stück für Stück. Coaches übernehmen Wettbewerbsstarts.</p>
</Seitenkopf>

<section aria-labelledby="geraete-titel" class="abschnitt">
  <h2 id="geraete-titel" class="zier">Geräte</h2>
  <div class="raster" style:--spalte="17rem">
    {#each geraete as g (g.id)}
      {@const vorhanden = s.geraete.includes(g.id)}
      <article class="blatt geraet" class:vorhanden>
        <h3><Piktogramm name="kolben" /> {g.name}</h3>
        <p class="klein">Zeigt: {g.zeigt}.</p>
        <p class="klein leise">{FREISCHALTUNG[g.id]}</p>
        {#if vorhanden}
          <p class="abzeichen moos"><Piktogramm name="haken" /> im Labor</p>
        {:else}
          <Aktionsknopf
            art="klein"
            grund={s.gestuet.geld < g.preis ? `Es fehlen ${formatGold(g.preis - s.gestuet.geld)}.` : null}
            onclick={() => spiel.tue((st) => kaufeGeraet(st, g.id), `${g.name} steht jetzt im Labor.`)}
          >
            Kaufen ({formatGold(g.preis)})
          </Aktionsknopf>
        {/if}
      </article>
    {/each}
  </div>
</section>

<div class="zweispaltig">
  <section class="blatt" aria-labelledby="personal-titel">
    <h2 id="personal-titel" class="zier"><Piktogramm name="person" /> Dein Personal</h2>
    <ul class="personal">
      {#each s.personal as p (p.id)}
        <li>
          <span>
            <strong>{p.name}</strong><br />
            <span class="klein">{stufeText(p)} · {formatGold(p.gehalt)} je Woche</span><br />
            <span class="klein leise">{wirkung(p)}</span>
          </span>
          <Aktionsknopf
            art="leise klein"
            grund={p.id === STALLBURSCHE.id ? 'gehört zum Gestüt' : null}
            onclick={() => spiel.tue((st) => entlassePersonal(st, p.id), `${p.name} hat das Gestüt verlassen.`)}
          >
            Entlassen
          </Aktionsknopf>
        </li>
      {/each}
    </ul>
  </section>

  <section class="blatt pergament" aria-labelledby="kandidaten-titel">
    <h2 id="kandidaten-titel" class="zier">Bewerbungen</h2>
    {#if kandidaten.length === 0}
      <p class="leise">Gerade sucht niemand eine Stelle.</p>
    {:else}
      <ul class="personal">
        {#each kandidaten as k (k.id)}
          <li>
            <span>
              <strong>{k.name}</strong><br />
              <span class="klein">{stufeText(k)} · {formatGold(k.gehalt)} je Woche · Handgeld {formatGold(k.handgeld)}</span><br />
              <span class="klein leise">{wirkung(k)}</span>
            </span>
            <Aktionsknopf
              art="klein"
              grund={s.gestuet.geld < k.handgeld ? `Es fehlen ${formatGold(k.handgeld - s.gestuet.geld)}.` : null}
              onclick={() => spiel.tue((st) => stellePersonalEin(st, k.id), `${k.name} ist eingestellt.`)}
            >
              Einstellen
            </Aktionsknopf>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<style>
  .abschnitt {
    margin-bottom: var(--a5);
  }
  .geraet {
    display: grid;
    gap: var(--a2);
    align-content: start;
  }
  .geraet h3 {
    margin: 0;
    display: flex;
    gap: var(--a2);
    align-items: center;
    font-size: var(--groesse-h3);
  }
  .geraet p {
    margin: 0;
  }
  .geraet.vorhanden {
    border-color: rgb(72 101 42 / 0.5);
  }
  .zweispaltig {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--a5);
    align-items: start;
  }
  @media (max-width: 900px) {
    .zweispaltig {
      grid-template-columns: 1fr;
    }
  }
  .personal {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--a3);
  }
  .personal li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--a3);
    align-items: start;
    padding-bottom: var(--a3);
    border-bottom: 1px solid rgb(110 80 40 / 0.15);
  }
</style>
