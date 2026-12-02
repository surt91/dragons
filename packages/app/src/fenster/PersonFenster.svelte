<!-- Gespräch mit einer angestellten Person: Rolle, Stufe, Erfahrung, Fortbildung, Gehalt, Wirkung; entlassen (außer dem Stallburschen). -->
<script lang="ts">
  import {
    type Personal, STALLBURSCHE, entlassePersonal, kalender, personalStatus, pruefeEntlassen, schickeAufFortbildung,
  } from '@drachen/kern';
  import Fenster from './Fenster.svelte';
  import Portraet from './Portraet.svelte';
  import Aktionsknopf from '../lib/komponenten/Aktionsknopf.svelte';
  import Info from '../lib/komponenten/Info.svelte';
  import type { InfoSchluessel } from '../lib/katalog.ts';
  import { spiel } from '../lib/spiel.svelte.ts';
  import { anzahl } from '../raeume/hilfen.ts';
  import { personBild, rolleText, stufeText, wirkungText } from './hilfen.ts';
  import { formatGold } from '../lib/texte.ts';

  interface Props {
    personalId: string;
    schliessen: () => void;
  }

  /** Persönlicher Gruß je angestellter Person (alle im „du“-Ton, klar unterscheidbare Stimmen). */
  const GRUSS_NACH_ID: Readonly<Partial<Record<string, string>>> = {
    [STALLBURSCHE.id]: '„Die Tröge sind voll, und deine Starts übernehme ich jederzeit gern.“',
    'flugjockey-wendel': '„Mit gutem Wind holen wir aus jedem deiner Flieger noch ein Stück heraus.“',
    'flugjockey-ilka': '„Ich fliege nur auf Bestzeit – gib mir deine schnellsten Tiere.“',
    'handlerin-ammerland': '„Haltung, Gang und Glanz entscheiden im Ring – ich mache deine Drachen vorzeigbar.“',
    'schiessmeister-konrad': '„Ruhig atmen, sauber anlegen – am Schießstand zählt jeder Funke.“',
    'arenameister-bruno': '„Im Ring schaut man dem Gegner in die Augen, nicht auf die Bänder.“',
    'talentspaeher-rudi': '„Ich schaue mir deine Drachen genau an – ein paar Stufen erkenne ich immer.“',
    'talentspaeherin-marga': '„Keine groben Schätzungen bei mir: Ich nenne dir jeden Wert auf den Punkt.“',
    'tieraerztin-hella': '„Ich prüfe das Blut auf Erbkrankheiten und pflege Blessuren rasch wieder gesund.“',
    'farbkundler-lorenz': '„Jeder Schimmer verrät sich in den Schuppen – ich lese Farbe und Muster ab.“',
    'anatomin-verena': '„Knochenbau, verdeckte Flügelanlagen und das Potenzial zeigen sich mir schon am Wuchs.“',
  };

  /** Standard-Gruß und Darstellung je Rolle – vollständig, damit eine neue Personalrolle hier einen Typfehler meldet. */
  const ROLLE_ANZEIGE = {
    coach: {
      gruss: '„Schick mich zu den Starts, wenn du selbst nicht führen willst.“',
      info: 'coach',
      koennen: (person: Personal, maxStufe: number) => `${person.stufe} von 10${maxStufe > person.stufe ? `, höchstens ${maxStufe}` : ', höchstes Können'}`,
    },
    wissenschaftler: {
      gruss: '„Ich sage dir, was ich in deinen Tieren sehe.“',
      info: 'wissenschaftler',
      koennen: (person: Personal, maxStufe: number) => `${stufeText(person)}${maxStufe > person.stufe ? `, höchstens ${maxStufe}` : ', höchstes Können'}`,
    },
  } as const satisfies Readonly<Record<Personal['rolle'], { readonly gruss: string; readonly info: InfoSchluessel; readonly koennen: (person: Personal, maxStufe: number) => string }>>;

  const grussFuer = (person: Personal): string => GRUSS_NACH_ID[person.id] ?? ROLLE_ANZEIGE[person.rolle].gruss;

  let { personalId, schliessen }: Props = $props();
  const s = $derived(spiel.stand);
  const p = $derived(s.personal.find((x) => x.id === personalId));
  const status = $derived(p ? personalStatus(s, p.id) : null);
  let fragen = $state(false);
</script>

{#if p && status}
  {@const anzeige = ROLLE_ANZEIGE[p.rolle]}
  <Fenster titel={p.name} untertitel={rolleText(p)} onschliessen={schliessen}>
    {#snippet portraet()}<Portraet name={p.name} rolle={rolleText(p)} bild={personBild(p)} />{/snippet}
    <p class="rede">{status.fortbildung ? `„Ich bin auf Fortbildung, ab Woche ${kalender(status.fortbildung.bisWoche).wocheImJahr} wieder da.“` : grussFuer(p)}</p>
    <dl class="steckbrief">
      <dt>Können</dt><dd data-personal-stufe={status.stufe}>{anzeige.koennen(p, status.maxStufe)}</dd>
      {#if status.stufe < status.maxStufe}
        <dt>Erfahrung</dt><dd data-personal-erfahrung="{status.erfahrung}/{status.erfahrungBisStufe}">{status.erfahrung} von {status.erfahrungBisStufe} bis zur nächsten Stufe</dd>
      {/if}
      {#if status.fortbildung}
        <dt>Fortbildung<Info von="fortbildung" /></dt><dd data-fortbildung="laeuft">Noch {anzahl(status.fortbildung.restWochen, 'Woche', 'Wochen')}, zurück ab Woche {kalender(status.fortbildung.bisWoche).wocheImJahr}</dd>
      {:else if status.fortbildungPreis !== null}
        <dt>Fortbildung<Info von="fortbildung" /></dt><dd data-fortbildung="bereit">{formatGold(status.fortbildungPreis)}, fehlt {anzahl(status.fortbildungWochen, 'Woche', 'Wochen')}</dd>
      {/if}
      <dt>Gehalt</dt><dd>{formatGold(p.gehalt)} je Woche</dd>
      <dt>Aufgabe<Info von={anzeige.info} /></dt><dd>{wirkungText(p)}</dd>
    </dl>
    {#snippet fuss()}
      {#if fragen}
        <span>{p.name} wirklich entlassen?</span>
        <button class="knopf" type="button" onclick={() => { if (spiel.tue((st) => entlassePersonal(st, p.id), `${p.name} hat das Gestüt verlassen.`)) schliessen(); }}>Ja</button>
        <button class="knopf leise" type="button" onclick={() => (fragen = false)}>Nein</button>
      {:else}
        <Aktionsknopf art="leise" grund={pruefeEntlassen(s, p.id)} onclick={() => (fragen = true)}>Entlassen …</Aktionsknopf>
        {#if !status.fortbildung && status.stufe < status.maxStufe && p.id !== STALLBURSCHE.id}
          <Aktionsknopf grund={status.fortbildungGrund} onclick={() => spiel.tue((st) => schickeAufFortbildung(st, p.id), `${p.name} reist zur Fortbildung ab.`)}>Fortbildung</Aktionsknopf>
        {/if}
        <button class="knopf" type="button" onclick={schliessen}>Danke</button>
      {/if}
    {/snippet}
  </Fenster>
{:else}
  <Fenster titel="Personal" breite="schmal" onschliessen={schliessen}><p>Diese Person arbeitet nicht mehr hier.</p></Fenster>
{/if}

<style>
  .rede {
    font-family: var(--schrift-titel);
    font-style: italic;
    font-size: 1.08em;
  }
</style>
