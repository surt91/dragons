<!-- Wahl des Kampftempos (`einstellungen.kampftempo`), im Menü und vor jedem K.-o.-Kampf. -->
<script lang="ts">
  import { einstellungen } from '../einstellungen.svelte.ts';
  import { KAMPFTEMPI, KAMPFTEMPO } from '../kampftempo.ts';
  import Info from './Info.svelte';
</script>

<span class="tempowahl" data-einstellung="kampftempo">
  <label><strong>Kampftempo</strong>
    <select bind:value={einstellungen.kampftempo}>
      {#each KAMPFTEMPI as t (t)}<option value={t}>{KAMPFTEMPO[t].name}</option>{/each}
    </select>
  </label><Info von="kampftempo" />
</span>

<style>
  .tempowahl,
  .tempowahl label {
    display: inline-flex;
    align-items: center;
    gap: var(--a2);
  }
</style>
