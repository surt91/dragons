/**
 * Spielstand-Export und -Import als Vollpaket (Menü, Spielstände, Einstieg, Gründung):
 * Sichert den Spielstand zusammen mit Wappen/Urkunde sowie lokalen Atelier-Porträts und Raum-Umdekorationen
 * in einer JSON-Datei; beim Import liest `leseSpielstandPaket` sowohl Vollpakete als auch ältere Spielstand-Dateien.
 */
import { atelierDeko } from './atelier-deko.svelte.ts';
import { ladeAlleDekos } from './atelier-speicher.ts';
import { ersetzePortraets, ladePortraets } from './portraetspeicher.ts';
import { dateiname, fehlerText } from './speicher.ts';
import { spiel } from './spiel.svelte.ts';
import { type GelesenesPaket, erzeugeSpielstandPaket, leseSpielstandPaket } from './spielstand-paket.ts';

/** Bietet einen Text als JSON-Datei zum Herunterladen an. */
export function ladeHerunter(name: string, text: string): void {
  bieteAn(name, new Blob([text], { type: 'application/json' }));
}

/** Bietet eine Datei zum Herunterladen an. */
export function bieteAn(name: string, inhalt: Blob): void {
  const url = URL.createObjectURL(inhalt);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lädt den aktuellen Spielstand samt Atelier-Porträts und Raum-Dekorationen als Vollpaket-Datei herunter. */
export async function speichereAlsDatei(): Promise<boolean> {
  try {
    const portraets = ladePortraets();
    const dekos = await ladeAlleDekos();
    const text = await erzeugeSpielstandPaket(spiel.stand, { portraets, dekos });
    const name = dateiname(spiel.stand);
    ladeHerunter(name, text);
    const mitAtelier = Object.keys(portraets).length > 0 || dekos.length > 0;
    spiel.melde(
      mitAtelier ? `Spielstand samt Atelier-Bildern als „${name}“ gespeichert.` : `Spielstand als „${name}“ gespeichert.`,
      'erfolg',
    );
    return true;
  } catch (e) {
    spiel.melde(`Speichern fehlgeschlagen: ${fehlerText(e)}`, 'fehler');
    return false;
  }
}

/** Wie `pruefeImportDatei` für einen Text, der schon vorliegt (automatische Sicherung). */
export function pruefeImportText(text: string, name: string): { paket: GelesenesPaket; dateiname: string } | null {
  try {
    return { paket: leseSpielstandPaket(text), dateiname: name };
  } catch (e) {
    spiel.melde(`Laden fehlgeschlagen: ${fehlerText(e)}`, 'fehler');
    return null;
  }
}

/** Liest und prüft eine gewählte Datei ohne den laufenden Stand zu verändern; bei Fehler erscheint eine Meldung. */
export async function pruefeImportDatei(datei: File): Promise<{ paket: GelesenesPaket; dateiname: string } | null> {
  try {
    return pruefeImportText(await datei.text(), datei.name);
  } catch (e) {
    spiel.melde(`Laden fehlgeschlagen: ${fehlerText(e)}`, 'fehler');
    return null;
  }
}

/**
 * Übernimmt ein geprüftes Paket als neuen Spielstand. Bei Vollpaketen werden lokale Atelier-Porträts und
 * Raum-Umdekorationen mit wiederhergestellt; bei älteren reinen Spielständen bleiben lokale Atelier-Bilder erhalten.
 * Die Bilder kommen erst an die Reihe, wenn der neue Stand gespeichert ist: Sonst stünde der alte mit fremden Bildern da.
 */
export async function uebernehmeSpielstandPaket(paket: GelesenesPaket, alsDateiGesichert: boolean): Promise<boolean> {
  if (!(await spiel.uebernehmeStand(paket.stand, alsDateiGesichert))) return false;
  let atelierHinweis = false;
  let atelierGeladen = false;
  if (paket.atelier !== null) {
    const portraetsOk = await ersetzePortraets(paket.atelier.portraets);
    const dekosOk = await atelierDeko.ersetzeAlle(paket.atelier.dekos);
    atelierGeladen = Object.keys(paket.atelier.portraets).length > 0 || paket.atelier.dekos.length > 0;
    atelierHinweis = !portraetsOk || !dekosOk;
  }
  const name = paket.stand.gestuet.name;
  spiel.melde(atelierGeladen
    ? `Spielstand „${name}“ samt Atelier-Bildern geladen.`
    : `Spielstand „${name}“ geladen.`, 'erfolg');
  if (atelierHinweis) {
    spiel.melde('Einige Atelier-Bilder passten nicht in den Browserspeicher; der Spielstand selbst ist vollständig geladen.', 'info');
  }
  return true;
}
