<script lang="ts">
  import Seitenkopf from '../lib/komponenten/Seitenkopf.svelte';
  import { link } from '../lib/navigation.svelte.ts';

  interface Props {
    pfad: string;
  }

  let { pfad }: Props = $props();
</script>

<Seitenkopf titel="Diese Seite gibt es nicht" symbol="info">
  <p>Unter „{pfad}“ wohnt kein Drache.</p>
</Seitenkopf>
<p><a class="knopf" href={link('gestuet')}>Zurück zum Gestüt</a></p>
