<!--
  Piktogramm: kleine Strichzeichnungen (24 × 24) in der Textfarbe.
  Dekorativ (aria-hidden), sofern kein `titel` angegeben ist. Piktogramme ergänzen Text,
  sie ersetzen ihn nie.
-->
<script lang="ts" module>
  /** SVG-Inhalte der Piktogramme (Pfade im 24er-Raster). */
  const ZEICHEN: Record<string, string> = {
    gestuet:
      '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-5.5h5V20"/><path d="M9.5 14.5l5 5.5M14.5 14.5l-5 5.5"/>',
    drache:
      '<path d="M2.5 12S6.5 5.5 12 5.5 21.5 12 21.5 12 17.5 18.5 12 18.5 2.5 12 2.5 12Z"/><path d="M12 7.2c-1.5 1.6-1.5 8 0 9.6 1.5-1.6 1.5-8 0-9.6Z" fill="currentColor"/><path d="M4.5 7.5 3 5M19.5 7.5 21 5"/>',
    ei: '<path d="M12 3c-3.9 0-7 6-7 11a7 7 0 0 0 14 0c0-5-3.1-11-7-11Z"/><path d="M8 13.5l2 1.5 2-2 2 2 2-1.5"/>',
    pokal:
      '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6h2.5a2.5 2.5 0 0 1-2.6 3.4"/><path d="M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5l.5-3.5Z"/>',
    waage:
      '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7 2.5 13a2.6 2.6 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.6 2.6 0 0 0 5 0L19 7Z"/><circle cx="12" cy="4" r="1"/>',
    kolben:
      '<path d="M9.5 3h5M10.5 3v6L5.2 18.2A1.9 1.9 0 0 0 6.9 21h10.2a1.9 1.9 0 0 0 1.7-2.8L13.5 9V3"/><path d="M7.4 15h9.2"/><circle cx="11" cy="17.6" r=".7" fill="currentColor"/><circle cx="14" cy="18.4" r=".5" fill="currentColor"/>',
    regler:
      '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    wuerfel:
      '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".9" fill="currentColor"/>',
    herz: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    herzVoll:
      '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor"/>',
    stern: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>',
    blitz: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
    thermik: '<path d="M8 20c-2-3 2-5 0-8s2-5 0-8M16 20c-2-3 2-5 0-8s2-5 0-8"/><path d="m10 6 2-2.5L14 6"/>',
    uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
    haken: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    kreuz: '<path d="M6 6l12 12M18 6 6 18"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    start: '<path d="M7 4.5v15l12-7.5-12-7.5Z"/>',
    neu: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
    pfeilRechts: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    pfeilHoch: '<path d="M12 20V5M6 11l6-6 6 6"/>',
    pfeilRunter: '<path d="M12 4v15M6 13l6 6 6-6"/>',
    auge: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    horn: '<path d="M6 20c0-7 3-13 12-16-3 4-4 8-4 16"/><path d="M8.5 13.5h5M7.5 17h6"/>',
    fluegel: '<path d="M3 18c2-7 7-12 18-14-2.5 3-2.6 5.4-1 7.5-3.4-.4-5 .8-5.6 3-1.6-1.3-3.7-1-5 .9-1.2-1-3.8-.6-6.4 2.6Z"/>',
    muster: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.7"/><circle cx="15.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="15.5" r="1.3"/><circle cx="16" cy="16" r=".9"/>',
    farbe: '<path d="M12 3.5s-6 6.6-6 10.6a6 6 0 0 0 12 0c0-4-6-10.6-6-10.6Z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
    schwanz: '<path d="M3 15c4 3 9 3 12-1s5-6 6-4"/><path d="m18.5 7.5 3 2.5-3.6 1.3"/>',
    haltung: '<circle cx="12" cy="5" r="2"/><path d="M12 7.5v6.5M7 10.5l5-1.5 5 1.5M9 20l3-6 3 6"/>',
  };
</script>

<script lang="ts">
  interface Props {
    name: string;
    /** Barrierefreier Titel; ohne Titel ist das Piktogramm dekorativ. */
    titel?: string;
    groesse?: string;
  }

  let { name, titel, groesse = '1.25em' }: Props = $props();
</script>

<svg
  viewBox="0 0 24 24"
  width={groesse}
  height={groesse}
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={titel ? 'img' : undefined}
  aria-hidden={titel ? undefined : 'true'}
  aria-label={titel}
  focusable="false"
>
  <!-- feste, eigene SVG-Inhalte (keine Nutzereingaben) -->
  {@html ZEICHEN[name] ?? ZEICHEN['info']}
</svg>

<style>
  svg {
    display: inline-block;
    flex: none;
    vertical-align: -0.2em;
  }
</style>
