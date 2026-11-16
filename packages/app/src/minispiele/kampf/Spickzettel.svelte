<!--
  Spickzettel des Kampfs: die vier Ansagen als kleine Bilder mit Namen, was sie ankündigen, ihr feines Zeichen und die
  Antwort nach Lehrbuch, darunter die Tafel „was schlägt was“. Alles aus dem Kern (`KOMMANDO`, `ZEICHEN`,
  `FEINE_ZEICHEN`, `AUFLOESUNG`); warum Finten und feine Zeichen zählen, steht im Katalog. Im laufenden Kampf jederzeit
  aufklappbar (Taste H), in der Einführung des Kampfs immer offen.
-->
<script lang="ts">
  import { FEINE_ZEICHEN, KOMMANDO, KOMMANDOS, ZEICHEN } from '@drachen/kern';
  import Info from '../../lib/komponenten/Info.svelte';
  import Zeichenbild from './Zeichenbild.svelte';
  import type { Kampffigur } from './figur.ts';
  import { tafelZeile } from './texte.ts';

  interface Props {
    /** Figur des Gegners für die kleinen Bilder (`null`: ohne Bilder). */
    figur: Kampffigur | null;
    /** Kleinere Bilder (in der Einführung). */
    knapp?: boolean;
  }

  let { figur, knapp = false }: Props = $props();
  const kreis = KOMMANDOS.flatMap((k) => tafelZeile(k).schlaegt.map((x) => ({ sieger: k, gegen: x })));
</script>

<div class="kampf-spickzettel" data-spickzettel>
  {#if knapp}
    <ul class="kampf-knapp klein">
      {#each KOMMANDOS as k (k)}
        {@const def = KOMMANDO[k]}
        <li data-zeichen={def.zeichen}>
          <Zeichenbild {figur} zeichen={def.zeichen} breite={84} />
          <span><span>{ZEICHEN[def.zeichen].name}</span> → <strong>{def.name}</strong><br /><span class="leise">{FEINE_ZEICHEN[def.fein].name}</span></span>
        </li>
      {/each}
    </ul>
  {:else}
  <table class="klein">
    <caption class="unsichtbar">Die vier Ansagen</caption>
    <thead>
      <tr><th scope="col">Ansage<Info von="kampfAnsage" /></th><th scope="col">kündigt an</th><th scope="col">feines Zeichen<Info von="kampfFinte" /></th>{#if !knapp}<th scope="col">Antwort</th>{/if}</tr>
    </thead>
    <tbody>
      {#each KOMMANDOS as k (k)}
        {@const def = KOMMANDO[k]}
        <tr data-zeichen={def.zeichen}>
          <th scope="row">
            <span class="kampf-ansage-zelle">
              <Zeichenbild {figur} zeichen={def.zeichen} breite={96} />
              <span>{ZEICHEN[def.zeichen].name}</span>
            </span>
          </th>
          <td><strong>{def.name}</strong></td>
          <td>{FEINE_ZEICHEN[def.fein].name}</td>
          {#if !knapp}<td>{KOMMANDO[def.lehrbuch].name}</td>{/if}
        </tr>
      {/each}
    </tbody>
  </table>
  {/if}
  <p class="klein kampf-kreis" data-tafel>
    <span>Was schlägt was<Info von="kampfKommandos" />:</span>
    {#each kreis as x, i (x.sieger + x.gegen)}{i > 0 ? ' · ' : ' '}<strong>{KOMMANDO[x.sieger].name}</strong> schlägt {KOMMANDO[x.gegen].name}{/each}.
  </p>
</div>

<style>
  .kampf-spickzettel {
    display: grid;
    gap: var(--a2);
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th,
  td {
    text-align: left;
    padding: 0.15rem 0.4rem;
    vertical-align: middle;
    border-bottom: 1px solid rgb(110 80 40 / 0.2);
  }
  thead th {
    font-weight: 600;
  }
  .kampf-ansage-zelle {
    display: flex;
    align-items: center;
    gap: var(--a2);
    font-weight: 400;
  }
  .kampf-knapp {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.2rem;
  }
  .kampf-knapp li {
    display: flex;
    align-items: center;
    gap: var(--a2);
  }
  .kampf-kreis {
    margin: 0;
  }
</style>
