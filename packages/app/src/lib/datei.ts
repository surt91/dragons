/** Spielstand als Datei herunterladen (Menü, vorbereitete Spielstände). */
import { spiel } from './spiel.svelte.ts';

export function speichereAlsDatei(): void {
  const { name, text } = spiel.export();
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  spiel.melde(`Spielstand als „${name}“ gespeichert.`, 'erfolg');
}
