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
    // Stadttor: zwei Türme mit spitzem Dach, dazwischen Mauer und Torbogen (Ort Stadt; die Waage steht für Handel und Vergleich)
    stadttor:
      '<path d="M3 20V9.5L5.5 4 8 9.5V20M16 20V9.5L18.5 4 21 9.5V20"/><path d="M3 9.5h5M16 9.5h5M8 11.5h8"/><path d="M9.7 20v-3.2a2.3 2.3 0 0 1 4.6 0V20"/><path d="M2 20h7.7M14.3 20H22"/>',
    kolben:
      '<path d="M9.5 3h5M10.5 3v6L5.2 18.2A1.9 1.9 0 0 0 6.9 21h10.2a1.9 1.9 0 0 0 1.7-2.8L13.5 9V3"/><path d="M7.4 15h9.2"/><circle cx="11" cy="17.6" r=".7" fill="currentColor"/><circle cx="14" cy="18.4" r=".5" fill="currentColor"/>',
    regler:
      '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    wuerfel:
      '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/>',
    futter: '<path d="M3 11.5h18a9 6.5 0 0 1-18 0Z"/><circle cx="8.5" cy="8.6" r="1.9"/><circle cx="13" cy="7.6" r="2.1"/><path d="m15.8 9.6 3.4-4.4"/>',
    muenze: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9v6"/>',
    kalender: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r=".8" fill="currentColor"/><circle cx="12" cy="14.5" r=".8" fill="currentColor"/>',
    stall: '<path d="M3 20V9l9-5 9 5v11"/><path d="M3 20h18M8 20v-6h8v6M8 14l8 6M16 14l-8 6"/>',
    temperatur: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 9v7"/>',
    buch: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7h8M8 10.5h6"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20.5c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
    speichern: '<path d="M5 3.5h11l3.5 3.5v13.5h-14.5Z"/><path d="M8 3.5v5h7v-5M8 20.5v-6h8v6"/>',
    laden: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M4 14.5v6h16v-6"/>',
    herunterladen: '<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5"/><path d="M4 14.5v6h16v-6"/>',
    warnung: '<path d="M12 3.5 2.5 20h19Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.3" r=".9" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    // Bauen und Ausbauen: Hammer mit gefülltem Kopf (sonst liest er sich klein wie eine Lupe)
    hammer: '<rect x="2" y="5.3" width="13" height="6" rx="1.2" transform="rotate(-45 8.5 8.3)" fill="currentColor"/><path d="m10.8 10.6 9.4 9.4" stroke-width="2.6"/>',
    stift: '<path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.5Z"/><path d="M14.5 6l3 3"/>',
    papierkorb: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".9" fill="currentColor"/>',
    herz: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    verband:
      '<g transform="rotate(-45 12 12)"><rect x="2" y="8.5" width="20" height="7" rx="3.5"/><path d="M8.5 8.5v7M15.5 8.5v7"/><circle cx="11" cy="11" r=".6" fill="currentColor"/><circle cx="13" cy="13" r=".6" fill="currentColor"/></g>',
    herzVoll:
      '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor"/>',
    foto: '<path d="M4 8h3.5l1.5-2.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
    stern: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>',
    blitz: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
    zielscheibe: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
    kampf: '<path d="M12 11.5 5 7.5v8Z"/><path d="M12 11.5l7-4v8Z"/><circle cx="12" cy="11.5" r="1.8" fill="currentColor"/><path d="m11 13-3 7.5 2-.8 1.2 1.8L12 14M13 13l3 7.5-2-.8-1.2 1.8L12 14"/>',
    thermik: '<path d="M8 20c-2-3 2-5 0-8s2-5 0-8M16 20c-2-3 2-5 0-8s2-5 0-8"/><path d="m10 6 2-2.5L14 6"/>',
    uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
    haken: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    kreuz: '<path d="M6 6l12 12M18 6 6 18"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    start: '<path d="M7 4.5v15l12-7.5-12-7.5Z"/>',
    neu: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
    brief: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="m3.6 6.6 8.4 7 8.4-7"/>',
    pfeilLinks: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    pfeilRechts: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    pfeilHoch: '<path d="M12 20V5M6 11l6-6 6 6"/>',
    pfeilRunter: '<path d="M12 4v15M6 13l6 6 6-6"/>',
    auge: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    stimme: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.6 6.4a8 8 0 0 1 0 11.2"/>',
    stumm: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z"/><path d="m15.5 9.5 5 5m0-5-5 5"/>',
    note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    horn: '<path d="M6 20c0-7 3-13 12-16-3 4-4 8-4 16"/><path d="M8.5 13.5h5M7.5 17h6"/>',
    fluegel: '<path d="M3 18c2-7 7-12 18-14-2.5 3-2.6 5.4-1 7.5-3.4-.4-5 .8-5.6 3-1.6-1.3-3.7-1-5 .9-1.2-1-3.8-.6-6.4 2.6Z"/>',
    muster: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.7"/><circle cx="15.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="15.5" r="1.3"/><circle cx="16" cy="16" r=".9"/>',
    farbe: '<path d="M12 3.5s-6 6.6-6 10.6a6 6 0 0 0 12 0c0-4-6-10.6-6-10.6Z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
    schwanz: '<path d="M3 15c4 3 9 3 12-1s5-6 6-4"/><path d="m18.5 7.5 3 2.5-3.6 1.3"/>',
    haltung: '<circle cx="12" cy="5" r="2"/><path d="M12 7.5v6.5M7 10.5l5-1.5 5 1.5M9 20l3-6 3 6"/>',
    // Daumenregister der Bücher (Steckbrief, Notizbuch)
    steckbrief: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10.3" r="2"/><path d="M5.6 16c.6-1.7 1.6-2.5 2.9-2.5s2.3.8 2.9 2.5"/><path d="M14 10h4.5M14 13.5h3.5"/>',
    gene: '<path d="M7 3c0 5 10 4.5 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 4.5-10 9s10 4 10 9"/><path d="M8.6 6h6.8M8.6 18h6.8"/>',
    stammbaum: '<circle cx="6" cy="5.5" r="2.2"/><circle cx="18" cy="5.5" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/><path d="M6 7.7V12h12V7.7M12 12v4.3"/>',
    ahnen: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><ellipse cx="12" cy="12" rx="5" ry="6.2"/><circle cx="12" cy="10.6" r="1.7"/><path d="M9.4 15.6c.6-1.4 1.5-2.1 2.6-2.1s2 .7 2.6 2.1"/>',
    notizbuch: '<rect x="5.5" y="3" width="14" height="18" rx="1.5"/><path d="M3.5 7h4M3.5 12h4M3.5 17h4"/><path d="M10.5 8h6M10.5 11.5h6M10.5 15h4"/>',
    schatz: '<path d="M4 11h16v8.5H4Z"/><path d="M4 11c0-3 3.5-5 8-5s8 2 8 5"/><path d="M4 14h16M11 12.5h2v3h-2Z"/>',
    karte: '<path d="M3.5 6 9 4l6 2 5.5-2v14L15 20l-6-2-5.5 2Z"/><path d="M9 4v14M15 6v14"/><path d="m11 10 2 2m0-2-2 2"/>',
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
