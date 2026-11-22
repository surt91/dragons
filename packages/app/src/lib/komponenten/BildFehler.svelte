<!--
  Gemeinsamer Fehler-Platzhalter für fehlgeschlagene Renderer-Bilder (DrachenBild, DrachenKopf, EiBild, buehne/Figur):
  gestrichelter Rahmen in `--fehler`, je nach Platz als Fläche mit Text („Bild nicht verfügbar“), kompakter Umriss
  (Medaillon, Ei) oder Bühnenfigur.
-->
<script lang="ts">
  interface Props {
    /** Darstellung: Fläche mit Text (DrachenBild), kompakter Umriss ohne Text (DrachenKopf, EiBild) oder Figur auf der Bühne. */
    form?: 'flaeche' | 'umriss' | 'figur';
    /** Text im Platzhalter (Standard: „Bild nicht verfügbar“ bei Fläche/Figur, leer bei Umriss). */
    text?: string | null;
    /** Alternativtext für Bildschirmleser (nur wenn die umschließende Komponente ihn nicht selbst trägt). */
    alt?: string;
    /** Technische Fehlermeldung für Bildschirmleser (visuell unsichtbar). */
    meldung?: string | null;
  }

  let { form = 'flaeche', text, alt, meldung = null }: Props = $props();
  const anzeige = $derived(text !== undefined ? text : form === 'umriss' ? null : 'Bild nicht verfügbar');
</script>

<span
  class="bild-fehler {form}"
  role={alt ? 'img' : undefined}
  aria-label={alt ? `${alt} – Bild nicht verfügbar` : undefined}
  aria-hidden={alt || anzeige || meldung ? undefined : 'true'}
>
  {#if anzeige}<span class="bild-fehler-text">{anzeige}</span>{/if}
  {#if meldung}<span class="unsichtbar">{meldung}</span>{/if}
</span>

<style>
  .bild-fehler {
    display: grid;
    place-items: center;
    align-content: center;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    color: var(--fehler);
    font-size: var(--groesse-klein);
    text-align: center;
  }
  .flaeche {
    position: relative;
    z-index: 1;
    border: 1px dashed rgb(161 38 27 / 0.5);
    border-radius: var(--rund);
  }
  .umriss {
    border: 1px dashed var(--fehler);
    border-radius: 50% 50% 46% 46% / 60% 60% 40% 40%;
  }
  .figur {
    border: 2px dashed var(--fehler);
    border-radius: 50% 50% 12% 12% / 40% 40% 10% 10%;
    background: color-mix(in srgb, var(--papier-hell) 60%, transparent);
  }
</style>
